#!/usr/bin/env python3
"""Extract authentic 192 Roland D-110/D-10/D-20 factory timbres (128 Preset ROM + 64 Internal)
from ic12.bin and D110.syx into D110FactoryPresets.gen.h and DT1 Model 0x16 .syx banks."""
import json, os, shutil

IC12_PATH = r"D:\desarrollos\ABDSynths\_RESOURCES\roms\Roland D110 (v1.06, v1.10 OS _ extra ROMs)\Roland D110 (v1.06, v1.10 OS _ extra ROMs)\r15179873-lh5310-97.ic12.bin"
D110_INT_SYX = r"D:\desarrollos\ABDSynths\_RESOURCES\roland\d110\d110.syx\d110.syx\D110.syx"
D110_ABDBANK = r"D:\desarrollos\ABDSynths\ABDMCX0X\WebUI\public\banks\PENDING\Roland_D110_V110.abdbank"
OUT_GEN_H = r"D:\desarrollos\ABDSynths\ABDShared\Code\SynthEngines\LinearArithmetic\D110FactoryPresets.gen.h"
OUT_BANKS = r"D:\desarrollos\ABDSynths\ABDRD110\Banks"

def unpack_rom_timbres(rom: bytes, start: int, count: int):
    off = start
    out = []
    for _ in range(count):
        hdr = rom[off:off+14]
        mute = hdr[12] & 0x0F
        off += 14
        buf = bytearray(246)
        buf[0:14] = hdr
        for p in range(4):
            if mute & (1 << p):
                buf[14 + p*58 : 14 + (p+1)*58] = rom[off:off+58]
                off += 58
        name = bytes(buf[0:10]).decode("ascii", errors="replace").strip()
        out.append((name, bytes(buf)))
    return out

def parse_syx_timbres(path: str):
    data = open(path, "rb").read()
    out = []
    i = 0
    while i < len(data):
        if data[i] == 0xF0:
            j = data.find(b"\xF7", i + 1)
            if j == -1: break
            if j - i >= 20 and data[i+1] == 0x41 and data[i+3] == 0x16 and data[i+4] == 0x12 and data[i+5] == 0x08:
                payload = data[i+8:j-1]
                if len(payload) >= 246:
                    b = payload[:246]
                    name = b[:10].decode("ascii", errors="replace").strip()
                    out.append((name, b))
            i = j + 1
        else:
            i += 1
    return out

def encode_dt1_bank(timbres):
    chunks = bytearray()
    for idx, (_, raw) in enumerate(timbres):
        addr = bytes([0x08, (idx * 2) & 0x7F, 0x00])
        body = addr + raw[:246]
        csum = (128 - (sum(body) & 0x7F)) & 0x7F
        chunks += bytes([0xF0, 0x41, 0x10, 0x16, 0x12]) + body + bytes([csum, 0xF7])
    return bytes(chunks)

def infer_cat(name: str) -> int:
    n = name.lower()
    if any(k in n for k in ("piano", "ep", "clav", "celest", "harpsi", "honky", "rhodes", "wurl")): return 0
    if any(k in n for k in ("bass",)): return 1
    if any(k in n for k in ("org", "accord", "harmonica")): return 2
    if any(k in n for k in ("str", "violin", "cello", "viola", "harp", "pizz", "pad", "choir", "chorale", "vox", "fant", "atmo", "soundtrack", "glass")): return 3
    if any(k in n for k in ("brass", "trump", "tromb", "horn", "tuba", "sax")): return 4
    if any(k in n for k in ("lead", "solo", "square", "flute", "picc", "oboe", "clarin", "bassoon", "whist", "pipe", "shaku", "pan", "recorder")): return 5
    if any(k in n for k in ("guit", "gtr", "sitar", "koto", "banjo", "mandol")): return 6
    if any(k in n for k in ("bell", "vibe", "marimba", "xylo", "glock", "mallet", "chime", "kalimba")): return 7
    if any(k in n for k in ("timp", "tom", "snare", "kick", "drum", "perc", "taiko", "cymb", "casta", "triang", "hit")): return 8
    return 9

def main():
    os.makedirs(OUT_BANKS, exist_ok=True)
    rom = open(IC12_PATH, "rb").read()
    bank_a = unpack_rom_timbres(rom, 0x4000, 64)
    bank_b = unpack_rom_timbres(rom, 0x68B0, 33) + unpack_rom_timbres(rom, 0x8000, 31)
    bank_i = parse_syx_timbres(D110_INT_SYX)[:64]
    assert len(bank_a) == 64 and len(bank_b) == 64 and len(bank_i) == 64
    all_presets = bank_a + bank_b + bank_i

    # Write DT1 .syx banks
    open(os.path.join(OUT_BANKS, "D110_Preset_A.syx"), "wb").write(encode_dt1_bank(bank_a))
    open(os.path.join(OUT_BANKS, "D110_Preset_B.syx"), "wb").write(encode_dt1_bank(bank_b))
    open(os.path.join(OUT_BANKS, "D110_Internal.syx"), "wb").write(encode_dt1_bank(bank_i))

    # Copy Roland_D110_V110.abdbank
    shutil.copy2(D110_ABDBANK, os.path.join(OUT_BANKS, "Roland_D110_V110.abdbank"))

    # Copy curated community/expansion D-110/D-10 banks
    curated = [
        ("d110_preset_a", "D-110 Preset ROM A", "D110_Preset_A.syx", "Roland D-110 v1.10", "64 timbres ROM Preset Bank A (A11–A88).", 64),
        ("d110_preset_b", "D-110 Preset ROM B", "D110_Preset_B.syx", "Roland D-110 v1.10", "64 timbres ROM Preset Bank B (B11–B88).", 64),
        ("d110_internal", "D-110 Factory Internal", "D110_Internal.syx", "Roland D-110 v1.10", "64 timbres internos de fábrica (i11–i88).", 64),
    ]
    extras = [
        ("d10_bocb", "D-10/110 Best of Christian Baum", "BOCB-D10.SYX", r"D:\desarrollos\ABDSynths\_RESOURCES\roland\d110\BOCB-D10.SYX", "Christian Baum", "Selección clásica de 64 timbres D-10/D-110."),
        ("d10_boi", "D-10/110 Best of Internet", "Boi-d10.syx", r"D:\desarrollos\ABDSynths\_RESOURCES\roland\d110\Boi-d10.syx", "Community", "Colección histórica Best of Internet (64 timbres)."),
        ("d110_bank1", "D-110 Expansion Bank 1", "Bank_1.syx", r"D:\desarrollos\ABDSynths\_RESOURCES\roland\d110\bank_1.syx\bank_1.syx\Bank_1.syx", "Roland / User", "Banco de expansión de 64 timbres LA32."),
        ("d110_bank2", "D-110 Expansion Bank 2", "Bank_2.syx", r"D:\desarrollos\ABDSynths\_RESOURCES\roland\d110\bank_2.syx\bank_2.syx\Bank_2.syx", "Roland / User", "Banco de expansión de 64 timbres LA32."),
    ]
    for bid, title, fn, src, author, desc in extras:
        if os.path.isfile(src):
            shutil.copy2(src, os.path.join(OUT_BANKS, fn))
            curated.append((bid, title, fn, author, desc, 64))

    index_json = [{"id": bid, "name": title, "filename": fn, "author": author, "description": desc, "count": cnt} for bid, title, fn, author, desc, cnt in curated]
    open(os.path.join(OUT_BANKS, "index.json"), "w", encoding="utf-8").write(json.dumps(index_json, indent=2, ensure_ascii=False) + "\n")

    # Emit D110FactoryPresets.gen.h (< 220 lines)
    lines = [
        "// AUTO-GENERATED FILE — DO NOT EDIT MANUALLY.",
        "// Source: ic12.bin (Preset A+B, 128 timbres) + D110.syx (Internal, 64 timbres)",
        "#pragma once",
        "#include <array>",
        "#include <cstddef>",
        "#include <cstdint>",
        "",
        "namespace abd::engines::la50::d110 {",
        "",
        "struct TimbrePreset {",
        "    const char* name;",
        "    int category;",
        "    bool isInternal;",
        "    std::array<std::uint8_t, 246> bytes;",
        "};",
        "",
        f"inline constexpr std::size_t kPresetCount = {len(all_presets)}u;",
        "",
        "inline constexpr std::array<TimbrePreset, kPresetCount> kPresets {{",
    ]
    for idx, (name, raw) in enumerate(all_presets):
        esc = name.replace("\\", "\\\\").replace('"', '\\"')
        cat = infer_cat(name)
        is_int = "true" if idx >= 128 else "false"
        hx = ",".join(f"0x{b:02X}" for b in raw)
        lines.append(f'    {{ "{esc}", {cat}, {is_int}, {{{{ {hx} }}}} }},')
    lines += ["}};", "", "} // namespace abd::engines::la50::d110", ""]
    open(OUT_GEN_H, "w", encoding="utf-8", newline="\n").write("\n".join(lines))
    print(f"OK: {len(all_presets)} presets -> {OUT_GEN_H} ({len(lines)} lines)")
    print("Bank A first 6:", [x[0] for x in bank_a[:6]])
    print("Bank B first 6:", [x[0] for x in bank_b[:6]])
    print("Internal first 6:", [x[0] for x in bank_i[:6]])

if __name__ == "__main__":
    main()
