cmake_minimum_required(VERSION 3.22)

if(APPLE AND NOT DEFINED CMAKE_OSX_ARCHITECTURES)
    set(CMAKE_OSX_ARCHITECTURES "x86_64;arm64" CACHE STRING "Build Universal Binary for macOS" FORCE)
endif()

project(ABDRD110 VERSION 0.1.0 LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

if(MSVC)
    set(CMAKE_MSVC_RUNTIME_LIBRARY "MultiThreaded$<$<CONFIG:Debug>:Debug>")
endif()

set(ABDSHARED_BUILD_AUTOUPDATER OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_HARDWAREDRIVERS OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_BANKMANAGER OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_AUDIOCOMPARATOR OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_PLUGINWRAPPER ON CACHE BOOL "" FORCE)

if(DEFINED ENV{ABDSHARED_CODE_DIR} AND NOT DEFINED ABDSHARED_CODE_DIR)
    set(ABDSHARED_CODE_DIR "$ENV{ABDSHARED_CODE_DIR}")
endif()
if(NOT DEFINED ABDSHARED_CODE_DIR)
    set(ABDSHARED_CODE_DIR "${CMAKE_CURRENT_LIST_DIR}/../../ABDShared/Code")
endif()
set(ABDSHARED_CODE_DIR "${ABDSHARED_CODE_DIR}" CACHE PATH "Path to ABDShared Code directory")
get_filename_component(ABDSHARED_SOURCE_ROOT "${ABDSHARED_CODE_DIR}" DIRECTORY)
add_subdirectory("${ABDSHARED_CODE_DIR}" "${CMAKE_BINARY_DIR}/ABDShared_build")

set(D110_ROOT "${CMAKE_CURRENT_LIST_DIR}/..")
include("${D110_ROOT}/DspSources.cmake")

add_library(abdrd110_engine STATIC ${ABDRD110_ADAPTER_SOURCES})
target_compile_definitions(abdrd110_engine PRIVATE ABDRD110_HAS_WORKSPACE_SEEDER=1)
target_include_directories(abdrd110_engine PUBLIC
    "${D110_ROOT}/Source"
    "${ABDSHARED_CODE_DIR}"
    "${ABDSHARED_SOURCE_ROOT}/SDKs/choc"
)
if(MSVC)
    target_compile_options(abdrd110_engine PRIVATE /W4 /wd4324 /permissive- /Zc:__cplusplus /Zc:inline)
else()
    target_compile_options(abdrd110_engine PRIVATE -Wall -Wextra -Wpedantic)
endif()
target_link_libraries(abdrd110_engine PUBLIC
    ABDShared::LinearArithmetic
    ABDShared::StructuredRompler
    ABDShared::SynthEngines
    ABDShared::SynthCore
    ABDShared::DspCore
    ABDShared::DspEffects
    ABDShared::DiagnosticProbe
    ABDShared::PluginWrapper
)

abd_add_synth_plugin(
    TARGET ABDRD110
    OUTPUT_NAME "ABDRD110"
    ENGINE_LIB abdrd110_engine
    WEBUI_DIST_DIR "${D110_ROOT}/WebUI/dist"
    WEBUI_SOURCE_DIR "${D110_ROOT}/WebUI"
    BUNDLE_IDENTIFIER "com.abdsynths.abdrd110"
    BUNDLE_VERSION "0.1.0"
    VST3_TUID "414244534431313053594E5448303031"
    AU_MANUFACTURER_NAME "ABD Synths"
    AU_MANUFACTURER_CODE "ABDS"
    AU_SUBTYPE_CODE "D110"
)

if(WIN32 AND TARGET ABDRD110_Standalone AND EXISTS "${D110_ROOT}/Assets/icons/abdrd110.rc")
    target_sources(ABDRD110_Standalone PRIVATE "${D110_ROOT}/Assets/icons/abdrd110.rc")
elseif(APPLE AND TARGET ABDRD110_Standalone AND EXISTS "${D110_ROOT}/Assets/icons/abdrd110.icns")
    set_source_files_properties("${D110_ROOT}/Assets/icons/abdrd110.icns" PROPERTIES MACOSX_PACKAGE_LOCATION "Resources")
    target_sources(ABDRD110_Standalone PRIVATE "${D110_ROOT}/Assets/icons/abdrd110.icns")
    set_target_properties(ABDRD110_Standalone PROPERTIES MACOSX_BUNDLE_ICON_FILE "abdrd110.icns")
endif()

set(D110_ROM_BANK_SIDECAR "${D110_ROOT}/Roland_D110_V110.abdbank")
if(NOT EXISTS "${D110_ROM_BANK_SIDECAR}")
    set(D110_ROM_BANK_SIDECAR "${D110_ROOT}/../ABDMCX0X/WebUI/dist/banks/PENDING/Roland_D110_V110.abdbank")
endif()
if(EXISTS "${D110_ROM_BANK_SIDECAR}")
    foreach(_mt_tgt IN ITEMS ABDRD110_Standalone ABDRD110_VST3 ABDRD110_CLAP)
        if(TARGET ${_mt_tgt})
            add_custom_command(TARGET ${_mt_tgt} POST_BUILD
                COMMAND ${CMAKE_COMMAND} -E make_directory "$<TARGET_FILE_DIR:${_mt_tgt}>/FactoryBanks/ABDRD110"
                COMMAND ${CMAKE_COMMAND} -E copy_if_different "${D110_ROM_BANK_SIDECAR}" "$<TARGET_FILE_DIR:${_mt_tgt}>/FactoryBanks/ABDRD110/Roland_D110_V110.abdbank"
                COMMENT "Staging Roland_D110_V110.abdbank sidecar seed next to ${_mt_tgt}"
            )
        endif()
    endforeach()
endif()

add_executable(ABDRD110_DrySmoke "${D110_ROOT}/Tests/D110DrySmoke.cpp")
target_link_libraries(ABDRD110_DrySmoke PRIVATE abdrd110_engine)
target_compile_definitions(ABDRD110_DrySmoke PRIVATE
    ABDRD110_TEST_BANK_PATH="${D110_ROM_BANK_SIDECAR}"
)
if(MSVC)
    target_compile_options(ABDRD110_DrySmoke PRIVATE /W4 /wd4324 /permissive- /Zc:__cplusplus /Zc:inline)
endif()
enable_testing()
add_test(NAME ABDRD110_DrySmoke COMMAND ABDRD110_DrySmoke)
