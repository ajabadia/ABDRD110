#pragma once
// D110PluginAdapter.h — Lock-free dual-engine PluginWrapper adapter for ABDRD110 (Roland D-110 / D-10 / D-20).

#include "DiagnosticProbe/DiagnosticSignalProbe.h"
#include "DspCore/Dac32kStage.h"
#include "PluginWrapper/AudioPatchMailbox.h"
#include "PluginWrapper/IPluginEngine.h"
#include "PluginWrapper/ParamGrouping.h"
#include "PluginWrapper/PluginBridgeJson.h"
#include "PluginWrapper/PluginEngineBase.h"
#include "PluginWrapper/SpscQueue.h"
#include "PluginWrapper/StandaloneSynthCommands.h"
#include "SynthCore/FlatParamStore.h"
#include "SynthEngines/LinearArithmetic/La50SoundEngine.h"
#include "SynthEngines/StructuredRompler/RomplerBankIndex.h"
#include "SynthEngines/StructuredRompler/RomplerWavePool.h"
#include "../Generated/ParameterRegistry.gen.h"
#include "D110MidiRouter.h"

#include <array>
#include <atomic>
#include <cstddef>
#include <cstdint>
#include <mutex>
#include <string>
#include <string_view>
#include <type_traits>

namespace abd::d110::plugin
{

struct D110PatchSnapshot
{
    abd::engines::la50::La50Patch patch {};
    std::array<char, 64> presetName {};
};

struct D110MidiChunk
{
    std::uint8_t bytes[320] {};
    std::uint16_t size { 0u };
};
static_assert(std::is_trivially_copyable_v<D110MidiChunk>, "D110MidiChunk must be trivially copyable");

class Abdrd110PluginEngine final : public abd::plugin::PluginEngineBase
{
public:
    static constexpr std::size_t kParamCount = ABDRD110::Registry::kParameterCount;
    static constexpr std::size_t kScopeSize = 128;

    Abdrd110PluginEngine();
    ~Abdrd110PluginEngine() override = default;

    void prepare(double sampleRate, int maxBlockSize) noexcept override;
    void reset() noexcept override;

    [[nodiscard]] const char* getEngineTypeId() const noexcept override { return "d110_synth"; }
    [[nodiscard]] const char* getEngineDisplayName() const noexcept override { return "ABDRD110"; }
    [[nodiscard]] bool supportsDrumMode() const noexcept override { return true; }
    [[nodiscard]] abd::engines::EngineDescriptor getDescriptor() const noexcept override
    { return { "d110_synth", "ABDRD110 (Roland D-110 / D-10 / D-20)", true, true, 16 }; }

    [[nodiscard]] const abd::engines::EngineControlInputDescriptor* getControlInputDescriptors(std::size_t& outCount) const noexcept override;
    void setControlInputs(const float* valuesByDestId, std::size_t arraySize) noexcept override;
    void clearControlInputs() noexcept override;
    void setTransportContext(const abd::engines::EngineTransportContext& ctx) noexcept override;

    [[nodiscard]] int getFactoryPresetCount() const noexcept override;
    [[nodiscard]] const char* getFactoryPresetName(int index) const noexcept override;
    [[nodiscard]] int getFactoryPresetCategory(int index) const noexcept override;
    bool loadFactoryPreset(int index) noexcept override;
    [[nodiscard]] const char* getCurrentPresetName() const noexcept override;

    [[nodiscard]] bool setParamByKey(std::string_view key, float value) noexcept override;
    [[nodiscard]] bool getParamByKey(std::string_view key, float& outValue) const noexcept override;
    [[nodiscard]] std::string serializeStateJson() const override;
    bool deserializeStateJson(std::string_view jsonText) override;

    void noteOn(int midiNote, float velocity01, float accent01 = 0.0f) noexcept override;
    void noteOff(int midiNote) noexcept override;
    void allNotesOff() noexcept override;
    void setSustainPedal(bool down) noexcept override;
    void handleRawMidi(const std::uint8_t* data, std::size_t size) noexcept override;

    [[nodiscard]] bool renderBlock(float* outL, float* outR, int numSamples) noexcept override;
    void processBlockBypassed(float* outL, float* outR, int numSamples) noexcept;
    [[nodiscard]] std::size_t getParamCount() const noexcept override;
    [[nodiscard]] const abd::plugin::ParamDescriptor* getParamDescriptors() const noexcept override;
    [[nodiscard]] float getParamByIndex(std::uint32_t index) const noexcept override;
    void setParamByIndex(std::uint32_t index, float plainValue) noexcept override;

    [[nodiscard]] std::uint32_t getLatencySamples() const noexcept override { return 0u; }
    [[nodiscard]] std::uint32_t getTailSamples() const noexcept override;

    std::string handleCustomBridgeCall(std::string_view method, std::string_view argsJson) override;
    [[nodiscard]] std::string getTelemetryJson() const override;

    bool mountBankFromFile(const std::string& filePath);
    bool mountBankFromMemory(const void* data, std::size_t sizeBytes);
    bool mountBankMemory(const void* data, std::size_t sizeBytes) override { return mountBankFromMemory(data, sizeBytes); }
    bool bootstrapWorkspaceAndMountBank();
    [[nodiscard]] bool isBankMounted() const noexcept { return bankMounted_.load(std::memory_order_relaxed); }
    [[nodiscard]] std::size_t mountedWaveCount() const noexcept { return mountedWaveCount_.load(std::memory_order_relaxed); }

    void syncStoreFromEngine() const noexcept;
    bool setEngineParamByKey(std::string_view key, float value) noexcept;

private:
    bool loadFactoryPresetLocked(int index) const noexcept;
    void publishSnapshotLocked() noexcept;
    void drainControlMidiMirrorLocked() const noexcept;
    void drainAudioQueues() noexcept;
    void processMidiChunkAudio(const D110MidiChunk& chunk) noexcept;

    mutable std::mutex controlMutex_;
    mutable abd::engines::La50SoundEngine controlEngine_ {};
    abd::rompler::RomplerBankIndex bankIndex_ {};
    mutable abd::synth::FlatParamStore<kParamCount> paramStore_ {};
    mutable D110MidiRouter controlMidiRouter_ {};
    mutable abd::engines::EngineTransportContext controlTransport_ {};
    mutable std::array<char, 64> currentPresetName_ {};

    abd::plugin::AudioPatchMailbox<D110PatchSnapshot> patchMailbox_ {};
    abd::plugin::LockFreeBankSlot<abd::rompler::RomplerWavePool> bankSlot_ {};
    abd::plugin::SpscQueue<abd::plugin::SynthUiCommand, 256> uiQueue_ {};
    abd::plugin::SpscQueue<D110MidiChunk, 32> audioMidiQueue_ {};
    mutable abd::plugin::SpscQueue<D110MidiChunk, 32> controlMidiMirrorQueue_ {};
    std::array<std::atomic<float>, abd::engines::La50SoundEngine::kNumControlInputs> controlInputAtomics_ {};
    std::atomic<bool> controlInputsDirty_ { false };
    std::atomic<double> transportBpmAtomic_ { 120.0 };
    std::atomic<float> transportMasterTuneAtomic_ { 0.0f };
    std::atomic<float> bendRangeAtomic_ { 2.0f };

    abd::rompler::RomplerWavePool audioFallbackWavePool_ {};
    abd::engines::La50SoundEngine audioEngine_ {};
    abd::dsp::Dac32kStage dac32k_ {};
    D110MidiRouter audioMidiRouter_ {};
    abd::engines::EngineTransportContext audioTransport_ {};
    abd::synth::DiagnosticSignalProbe probe_ {};

    std::array<abd::plugin::ParamDescriptor, kParamCount> descriptors_ {};
    abd::plugin::ParamGroupRegistry groups_ {};
    double sampleRate_ { 48000.0 };
    std::array<std::atomic<float>, kScopeSize> scopeRing_ {};
    std::atomic<std::size_t> scopeWritePos_ { 0u };
    std::atomic<float> peakL_ { 0.0f }, peakR_ { 0.0f };
    std::atomic<int> activeVoices_ { 0 };
    mutable std::atomic<int> currentPresetIndex_ { 0 };
    std::atomic<bool> bankMounted_ { false };
    std::atomic<std::size_t> mountedWaveCount_ { 0u };
};

} // namespace abd::d110::plugin
