# Shared JUCE-free C++20 adapter sources for ABDRD110.
# Consumed identically by dry/CMakeLists.txt and wasm/CMakeLists.txt.

set(ABDRD110_ADAPTER_SOURCES
    "${CMAKE_CURRENT_LIST_DIR}/Source/Plugin/D110PluginAdapter.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Plugin/D110PluginAudio.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Plugin/D110PluginBootstrap.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Plugin/D110PluginState.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Plugin/D110PluginRpc.cpp"
)
