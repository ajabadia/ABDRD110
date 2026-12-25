cmake_minimum_required(VERSION 3.22)
project(ABDRD110_Headless VERSION 0.1.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

enable_testing()

if(NOT ABDSHARED_CODE_DIR AND DEFINED ENV{ABDSHARED_CODE_DIR})
    set(ABDSHARED_CODE_DIR "$ENV{ABDSHARED_CODE_DIR}")
endif()
if(NOT ABDSHARED_CODE_DIR)
    set(ABDSHARED_CODE_DIR "${CMAKE_CURRENT_LIST_DIR}/../ABDShared/Code")
endif()
set(ABDSHARED_BUILD_SYNTHCORE_TESTS OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_SYNTHENGINES_TESTS OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_DSPCORE_TESTS OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_DSPEFFECTS_TESTS OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_HARDWAREDRIVERS OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_HARDWAREMIDIDETECT OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_BANKMANAGER OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_PLUGINWRAPPER OFF CACHE BOOL "" FORCE)

add_subdirectory("${ABDSHARED_CODE_DIR}" "${CMAKE_BINARY_DIR}/ABDShared_build")
include("${CMAKE_CURRENT_LIST_DIR}/DspSources.cmake")

set(ABDRD110_TEST_BANK_PATH "${CMAKE_CURRENT_LIST_DIR}/../WORKING FOLDER/ABDSynths/ABDRD110/Banks/Factory/Roland_D110_V110.abdbank"
    CACHE FILEPATH "Factory Roland_D110_V110.abdbank fixture for C++ tests; bank checks skip when missing")
get_filename_component(ABDRD110_TEST_BANK_PATH_ABS "${ABDRD110_TEST_BANK_PATH}" ABSOLUTE BASE_DIR "${CMAKE_CURRENT_LIST_DIR}")
file(TO_CMAKE_PATH "${ABDRD110_TEST_BANK_PATH_ABS}" ABDRD110_TEST_BANK_PATH_CMAKE)

add_executable(ABDRD110_DrySmoke
    Tests/D110DrySmoke.cpp
    ${ABDRD110_ADAPTER_SOURCES}
)
target_include_directories(ABDRD110_DrySmoke PRIVATE
    "${CMAKE_CURRENT_LIST_DIR}/Source"
    "${ABDSHARED_CODE_DIR}"
    "${ABDSHARED_CODE_DIR}/../SDKs/choc"
)
target_compile_definitions(ABDRD110_DrySmoke PRIVATE
    ABDRD110_TEST_BANK_PATH="${ABDRD110_TEST_BANK_PATH_CMAKE}"
)
target_link_libraries(ABDRD110_DrySmoke PRIVATE
    ABDShared::LinearArithmetic
    ABDShared::StructuredRompler
    ABDShared::SynthEngines
    ABDShared::SynthCore
    ABDShared::DspCore
    ABDShared::DspEffects
    ABDShared::DiagnosticProbe
    ABDShared::Testing
)
add_test(NAME ABDRD110_DrySmoke COMMAND ABDRD110_DrySmoke)

add_executable(ABDRD110_PluginAdapterTests
    Tests/D110PluginAdapterTests.cpp
    ${ABDRD110_ADAPTER_SOURCES}
)
target_include_directories(ABDRD110_PluginAdapterTests PRIVATE
    "${CMAKE_CURRENT_LIST_DIR}/Source"
    "${ABDSHARED_CODE_DIR}"
    "${ABDSHARED_CODE_DIR}/../SDKs/choc"
)
target_compile_definitions(ABDRD110_PluginAdapterTests PRIVATE
    ABDRD110_TEST_BANK_PATH="${ABDRD110_TEST_BANK_PATH_CMAKE}"
)
target_link_libraries(ABDRD110_PluginAdapterTests PRIVATE
    ABDShared::LinearArithmetic
    ABDShared::StructuredRompler
    ABDShared::SynthEngines
    ABDShared::SynthCore
    ABDShared::DspCore
    ABDShared::DspEffects
    ABDShared::DiagnosticProbe
    ABDShared::Testing
)
add_test(NAME ABDRD110_PluginAdapterTests COMMAND ABDRD110_PluginAdapterTests)
