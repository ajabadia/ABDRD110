#include "D110PluginAdapter.h"

#if defined(ABDRD110_HAS_WORKSPACE_SEEDER)
#include "PluginWrapper/BanksWorkspaceSeeder.h"
#endif

#include <cstdlib>
#include <filesystem>
#include <string>
#include <utility>
#include <vector>

namespace abd::d110::plugin
{

bool Abdrd110PluginEngine::mountBankFromFile(const std::string& filePath)
{
    if (filePath.empty() || !std::filesystem::exists(filePath)) return false;

    abd::rompler::RomplerBankIndex nextIdx;
    if (!nextIdx.indexFromFilePath(filePath, "roland_d110_v110")) return false;

    std::lock_guard<std::mutex> lk(engineMutex_);
    standaloneEngine_.wavePool().clear();
    const std::size_t loaded = nextIdx.preloadAllWaves(standaloneEngine_.wavePool());
    if (loaded == 0u) return false;

    bankIndex_ = std::move(nextIdx);
    standaloneEngine_.engine().setPreferredBankId("roland_d110_v110");
    standaloneEngine_.engine().attachWavePool(&standaloneEngine_.wavePool());
    bankMounted_.store(true, std::memory_order_relaxed);
    mountedWaveCount_.store(loaded, std::memory_order_relaxed);
    return true;
}

bool Abdrd110PluginEngine::mountBankFromMemory(const void* data, std::size_t sizeBytes)
{
    if (!data || sizeBytes < 22u) return false;

    abd::rompler::RomplerBankIndex nextIdx;
    if (!nextIdx.indexFromMemory(data, sizeBytes, "roland_d110_v110")) return false;

    std::lock_guard<std::mutex> lk(engineMutex_);
    standaloneEngine_.wavePool().clear();
    const std::size_t loaded = nextIdx.preloadAllWaves(standaloneEngine_.wavePool());
    if (loaded == 0u) return false;

    bankIndex_ = std::move(nextIdx);
    standaloneEngine_.engine().setPreferredBankId("roland_d110_v110");
    standaloneEngine_.engine().attachWavePool(&standaloneEngine_.wavePool());
    bankMounted_.store(true, std::memory_order_relaxed);
    mountedWaveCount_.store(loaded, std::memory_order_relaxed);
    return true;
}

bool Abdrd110PluginEngine::bootstrapWorkspaceAndMountBank()
{
#if defined(ABDRD110_HAS_WORKSPACE_SEEDER)
    std::vector<abd::plugin::FactoryBankSeed> seeds;
    abd::plugin::FactoryBankSeed romSeed;
    romSeed.filename = "Roland_D110_V110.abdbank";
    seeds.push_back(std::move(romSeed));

    const auto boot = abd::plugin::ensureModelWorkspace("ABDRD110", seeds);
    if (boot.configured)
    {
        const auto romPath = abd::plugin::findFactoryBankInWorkspace("ABDRD110", "Roland_D110_V110.abdbank");
        if (!romPath.empty() && mountBankFromFile(romPath.string())) return true;
    }
#endif
    if (const char* envPath = std::getenv("ABDRD110_BANK_PATH"))
        if (*envPath && std::filesystem::exists(envPath) && mountBankFromFile(envPath)) return true;
    static constexpr const char* kDevFallbacks[] = {
        "D:/desarrollos/ABDSynths/ABDRD110/Roland_D110_V110.abdbank",
        "D:/desarrollos/ABDSynths/ABDMCX0X/WebUI/dist/banks/PENDING/Roland_D110_V110.abdbank",
        "../Roland_D110_V110.abdbank",
    };
    for (const char* p : kDevFallbacks)
        if (std::filesystem::exists(p) && mountBankFromFile(p)) return true;
    return false;
}

} // namespace abd::d110::plugin
