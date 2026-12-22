#include "D110PluginAdapter.h"
#include "D110ParamBridge.h"
#include "SynthEngines/LinearArithmetic/D110FactoryPresets.gen.h"

#include <algorithm>
#include <cstring>
#include <string_view>

namespace abd::d110::plugin
{

Abdrd110PluginEngine::Abdrd110PluginEngine()
{
    groups_.addGroup({ 1u, "Oscillators", 0u });
    groups_.addGroup({ 2u, "Filter", 0u });
    groups_.addGroup({ 3u, "Envelopes", 0u });
    groups_.addGroup({ 4u, "LFO", 0u });
    groups_.addGroup({ 5u, "Pitch", 0u });
    groups_.addGroup({ 6u, "Voice", 0u });
    groups_.addGroup({ 7u, "Effects", 0u });
    groups_.addGroup({ 8u, "Master", 0u });

    for (std::size_t i = 0; i < kParamCount; ++i)
    {
        const auto& s = ABDRD110::Registry::kParameters[i];
        std::uint32_t flags = abd::plugin::kParamAutomatable;
        if (s.valueType == 3u) flags |= abd::plugin::kParamBoolean;
        else if (s.isDiscrete) flags |= abd::plugin::kParamStepped;
        if (std::string_view(s.id).find("_reserved") != std::string_view::npos)
            flags = abd::plugin::kParamHidden | abd::plugin::kParamReadOnly; // index-stability slot, no engine target
        descriptors_[i] = { s.index, s.id, s.name, s.group, s.minValue, s.maxValue, s.defaultValue, flags };
        paramStore_.registerSlot(abd::synth::FlatParamSlotMeta {
            s.id, s.minValue, s.maxValue, s.defaultValue, s.isDiscrete
        });
        groups_.assignParam(s.index, groupIdForName(s.group));
    }

    auto& eng = standaloneEngine_.engine();
    eng.configureAsD110();
    eng.prepare(48000.0, 512);
    probe_.prepare(48000.0);
    (void)bootstrapWorkspaceAndMountBank();
    (void)loadFactoryPresetLocked(0);
    syncStoreFromEngine();
}

void Abdrd110PluginEngine::prepare(double sampleRate, int maxBlockSize) noexcept
{
    std::lock_guard<std::mutex> lk(engineMutex_);
    sampleRate_ = (sampleRate > 1000.0) ? sampleRate : 48000.0;
    standaloneEngine_.engine().prepare(sampleRate_, maxBlockSize);
    dac32k_.prepare(sampleRate_, 32000.0, 14200.0);
    dac32k_.setEnabled(dac32kEnabled_);
    probe_.setSampleRate(sampleRate_);
}

void Abdrd110PluginEngine::reset() noexcept
{
    std::lock_guard<std::mutex> lk(engineMutex_);
    standaloneEngine_.engine().reset();
    dac32k_.reset();
    probe_.reset();
    midiRouter_.reset();
    liveTransport_.pitchBendSemitones = 0.0f;
    liveTransport_.modWheel01 = 0.0f;
    liveTransport_.aftertouch01 = 0.0f;
    scopeRing_.fill(0.0f);
    scopeWritePos_ = 0u;
    peakL_.store(0.0f, std::memory_order_relaxed);
    peakR_.store(0.0f, std::memory_order_relaxed);
}

const abd::engines::EngineControlInputDescriptor*
Abdrd110PluginEngine::getControlInputDescriptors(std::size_t& outCount) const noexcept
{
    return standaloneEngine_.engine().getControlInputDescriptors(outCount);
}

void Abdrd110PluginEngine::setControlInputs(const float* v, std::size_t n) noexcept
{
    std::lock_guard<std::mutex> lk(engineMutex_);
    standaloneEngine_.engine().setControlInputs(v, n);
}

void Abdrd110PluginEngine::clearControlInputs() noexcept
{
    std::lock_guard<std::mutex> lk(engineMutex_);
    standaloneEngine_.engine().clearControlInputs();
}

void Abdrd110PluginEngine::setTransportContext(const abd::engines::EngineTransportContext& ctx) noexcept
{
    std::lock_guard<std::mutex> lk(engineMutex_);
    if (ctx.bpm > 10.0) liveTransport_.bpm = ctx.bpm;
    liveTransport_.masterTuneSemitones = ctx.masterTuneSemitones;
    standaloneEngine_.engine().setTransportContext(liveTransport_);
}

int Abdrd110PluginEngine::getFactoryPresetCount() const noexcept
{
    return static_cast<int>(abd::engines::la50::d110::kPresetCount);
}

const char* Abdrd110PluginEngine::getFactoryPresetName(int i) const noexcept
{
    if (i < 0 || static_cast<std::size_t>(i) >= abd::engines::la50::d110::kPresetCount) return "Init";
    return abd::engines::la50::d110::kPresets[static_cast<std::size_t>(i)].name;
}

int Abdrd110PluginEngine::getFactoryPresetCategory(int i) const noexcept
{
    if (i < 0 || static_cast<std::size_t>(i) >= abd::engines::la50::d110::kPresetCount) return 0;
    return abd::engines::la50::d110::kPresets[static_cast<std::size_t>(i)].category;
}

bool Abdrd110PluginEngine::loadFactoryPresetLocked(int index) noexcept
{
    if (index < 0 || static_cast<std::size_t>(index) >= abd::engines::la50::d110::kPresetCount) return false;
    const auto& p = abd::engines::la50::d110::kPresets[static_cast<std::size_t>(index)];
    auto& eng = standaloneEngine_.engine();
    const auto activeProfile = eng.patch().profile;
    if (!eng.loadMt32Timbre246(p.bytes.data())) return false;
    eng.setModelProfile(activeProfile);
    currentPresetIndex_.store(index, std::memory_order_relaxed);
    currentPresetName_.fill('\0');
    const std::size_t len = std::min<std::size_t>(std::strlen(p.name), currentPresetName_.size() - 1u);
    std::memcpy(currentPresetName_.data(), p.name, len);
    syncStoreFromEngine();
    return true;
}

bool Abdrd110PluginEngine::loadFactoryPreset(int index) noexcept
{
    std::lock_guard<std::mutex> lk(engineMutex_);
    pendingProgramChange_.store(-1, std::memory_order_relaxed);
    return loadFactoryPresetLocked(index);
}

const char* Abdrd110PluginEngine::getCurrentPresetName() const noexcept
{
    return currentPresetName_[0] ? currentPresetName_.data() : "D-110 Init";
}

std::size_t Abdrd110PluginEngine::getParamCount() const noexcept { return descriptors_.size(); }
const abd::plugin::ParamDescriptor* Abdrd110PluginEngine::getParamDescriptors() const noexcept { return descriptors_.data(); }

} // namespace abd::d110::plugin

namespace abd::plugin
{

const PluginDescriptor& getPluginDescriptor()
{
    static const PluginDescriptor kDesc {
        "com.abdsynths.abdrd110",
        "ABDRD110",
        "ABD Synths",
        "https://abdsynths.com",
        "0.1.0",
        "Roland D-110 / D-10 / D-20 Linear Arithmetic Synthesizer",
        'D110',
        1024,
        768,
        true,
        true,
        0u,
    };
    return kDesc;
}

std::unique_ptr<IPluginEngine> createPluginEngine()
{
    return std::make_unique<abd::d110::plugin::Abdrd110PluginEngine>();
}

} // namespace abd::plugin
