cmake_minimum_required(VERSION 3.22)
project(ABDRD110 VERSION 0.1.0 LANGUAGES C CXX)
if(MSVC)
    set(CMAKE_MSVC_RUNTIME_LIBRARY "MultiThreaded$<$<CONFIG:Debug>:Debug>")
endif()

if(DEFINED ENV{ABDSHARED_CODE_DIR} AND NOT DEFINED ABDSHARED_CODE_DIR)
    set(ABDSHARED_CODE_DIR "$ENV{ABDSHARED_CODE_DIR}")
endif()
if(NOT DEFINED ABDSHARED_CODE_DIR)
    set(ABDSHARED_CODE_DIR "${CMAKE_CURRENT_LIST_DIR}/../../ABDShared/Code")
endif()
set(ABDSHARED_CODE_DIR "${ABDSHARED_CODE_DIR}" CACHE PATH "Path to ABDShared Code directory")

include("${ABDSHARED_CODE_DIR}/PluginWrapper/PluginWrapper.cmake")
abd_init_dry_project()
add_subdirectory("${ABDSHARED_CODE_DIR}" "${CMAKE_BINARY_DIR}/ABDShared_build")
include("${ABDSHARED_CODE_DIR}/PluginWrapper/SynthFactory.cmake")

set(D110_ROOT "${CMAKE_CURRENT_LIST_DIR}/..")
include("${D110_ROOT}/DspSources.cmake")

abd_declare_synth_engine(
    TARGET abdrd110_engine
    ROOT_DIR "${D110_ROOT}"
    SOURCES ${ABDRD110_ADAPTER_SOURCES}
    COMPILE_DEFS ABDRD110_HAS_WORKSPACE_SEEDER=1
    LINK_LIBS ABDShared::LinearArithmetic ABDShared::StructuredRompler ABDShared::SynthEngines ABDShared::SynthCore ABDShared::DspCore ABDShared::DspEffects ABDShared::DiagnosticProbe ABDShared::PluginWrapper
)

abd_declare_synth_plugin_from_manifest(
    TARGET ABDRD110
    ROOT_DIR "${D110_ROOT}"
    ENGINE_LIB abdrd110_engine
    VERSION "0.1.0"
)

set(D110_ROM_BANK_SIDECAR "${D110_ROOT}/../WORKING FOLDER/ABDSynths/ABDRD110/Banks/Factory/Roland_D110_V110.abdbank")
if(EXISTS "${D110_ROM_BANK_SIDECAR}")
    foreach(_tgt IN ITEMS ABDRD110_Standalone ABDRD110_VST3 ABDRD110_CLAP)
        if(TARGET ${_tgt})
            add_custom_command(TARGET ${_tgt} POST_BUILD
                COMMAND ${CMAKE_COMMAND} -E make_directory "$<TARGET_FILE_DIR:${_tgt}>/FactoryBanks/ABDRD110"
                COMMAND ${CMAKE_COMMAND} -E copy_if_different "${D110_ROM_BANK_SIDECAR}" "$<TARGET_FILE_DIR:${_tgt}>/FactoryBanks/ABDRD110/Roland_D110_V110.abdbank"
                COMMENT "Staging Roland_D110_V110.abdbank sidecar seed next to ${_tgt}"
            )
        endif()
    endforeach()
endif()

add_executable(ABDRD110_DrySmoke "${D110_ROOT}/Tests/D110DrySmoke.cpp")
target_link_libraries(ABDRD110_DrySmoke PRIVATE abdrd110_engine)
target_compile_definitions(ABDRD110_DrySmoke PRIVATE ABDRD110_TEST_BANK_PATH="${D110_ROM_BANK_SIDECAR}")

enable_testing()
add_test(NAME ABDRD110_DrySmoke COMMAND ABDRD110_DrySmoke)
abd_add_synth_tier1_gate(TARGET ABDRD110_Tier1Gate PLUGIN_TARGET ABDRD110 ENGINE_LIB abdrd110_engine GOLDEN_FILE "${D110_ROOT}/Tests/fixtures/golden_audio.json")
