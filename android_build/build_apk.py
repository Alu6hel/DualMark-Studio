# -*- coding: utf-8 -*-
import os
import sys
import shutil
import subprocess
import zipfile

def run_cmd(cmd, cwd=None):
    print(f"Running: {cmd}")
    res = subprocess.run(cmd, shell=True, cwd=cwd, capture_output=True, text=True)
    if res.returncode != 0:
        print(f"STDERR:\n{res.stderr}")
        print(f"STDOUT:\n{res.stdout}")
        raise RuntimeError(f"Command failed with code {res.returncode}: {cmd}")
    return res.stdout

def build_apk():
    script_dir = os.path.dirname(os.path.abspath(__file__))
    root_dir = os.path.dirname(script_dir)
    web_app_dir = os.path.join(root_dir, "web_app")
    assets_dir = os.path.join(script_dir, "assets")
    assets_web_app_dir = os.path.join(assets_dir, "web_app")
    build_dir = os.path.join(script_dir, "build")

    sdk_dir = r"C:\Users\Alu\AppData\Local\Android\Sdk"
    android_jar = os.path.join(sdk_dir, "platforms", "android-36", "android.jar")
    build_tools = os.path.join(sdk_dir, "build-tools", "36.0.0")
    aapt2 = os.path.join(build_tools, "aapt2.exe")
    d8 = os.path.join(build_tools, "d8.bat")
    zipalign = os.path.join(build_tools, "zipalign.exe")
    apksigner = os.path.join(build_tools, "apksigner.bat")

    print("=== Step 1: Syncing web_app/ to android assets/web_app/ ===")
    if not os.path.exists(web_app_dir):
        raise RuntimeError("web_app directory does not exist!")
    
    if os.path.exists(assets_dir):
        shutil.rmtree(assets_dir)
    os.makedirs(assets_dir, exist_ok=True)
    shutil.copytree(web_app_dir, assets_web_app_dir)
    print(f"Web assets copied to {assets_web_app_dir}")

    # Recreate build directory
    if os.path.exists(build_dir):
        shutil.rmtree(build_dir)
    os.makedirs(build_dir, exist_ok=True)
    os.makedirs(os.path.join(build_dir, "gen"), exist_ok=True)
    os.makedirs(os.path.join(build_dir, "classes"), exist_ok=True)
    os.makedirs(os.path.join(build_dir, "dex"), exist_ok=True)

    print("=== Step 2: Compiling Android resources with AAPT2 ===")
    compiled_res = os.path.join(build_dir, "compiled_res.zip")
    res_dir = os.path.join(script_dir, "res")
    run_cmd(f'"{aapt2}" compile --dir "{res_dir}" -o "{compiled_res}"')

    print("=== Step 3: Linking Android resources ===")
    manifest = os.path.join(script_dir, "AndroidManifest.xml")
    gen_dir = os.path.join(build_dir, "gen")
    res_apk = os.path.join(build_dir, "resources.apk")
    run_cmd(f'"{aapt2}" link "{compiled_res}" -I "{android_jar}" --manifest "{manifest}" --java "{gen_dir}" -o "{res_apk}" --auto-add-overlay')

    print("=== Step 4: Compiling Java Sources ===")
    java_files = []
    for root, _, files in os.walk(os.path.join(script_dir, "src")):
        for f in files:
            if f.endswith(".java"):
                java_files.append(os.path.join(root, f))
    for root, _, files in os.walk(gen_dir):
        for f in files:
            if f.endswith(".java"):
                java_files.append(os.path.join(root, f))

    classes_dir = os.path.join(build_dir, "classes")
    sources_arg = " ".join([f'"{f}"' for f in java_files])
    run_cmd(f'javac -encoding UTF-8 -cp "{android_jar}" -d "{classes_dir}" {sources_arg}')

    print("=== Step 5: Converting Bytecode to DEX with D8 ===")
    class_files = []
    for root, _, files in os.walk(classes_dir):
        for f in files:
            if f.endswith(".class"):
                class_files.append(os.path.join(root, f))
    
    classes_arg = " ".join([f'"{f}"' for f in class_files])
    dex_dir = os.path.join(build_dir, "dex")
    run_cmd(f'"{d8}" --output "{dex_dir}" --lib "{android_jar}" {classes_arg}')

    print("=== Step 6: Packaging & Aligning APK ===")
    unaligned_apk = os.path.join(build_dir, "unaligned.apk")
    shutil.copyfile(res_apk, unaligned_apk)

    # Inject classes.dex into unaligned.apk
    with zipfile.ZipFile(unaligned_apk, "a") as z:
        dex_path = os.path.join(dex_dir, "classes.dex")
        z.write(dex_path, "classes.dex")
        
        # Inject assets/
        for root, _, files in os.walk(assets_dir):
            for f in files:
                full_path = os.path.join(root, f)
                rel_path = os.path.relpath(full_path, script_dir)
                z.write(full_path, rel_path.replace("\\", "/"))

    aligned_apk = os.path.join(build_dir, "aligned.apk")
    if os.path.exists(aligned_apk):
        os.remove(aligned_apk)
    run_cmd(f'"{zipalign}" -f -p 4 "{unaligned_apk}" "{aligned_apk}"')

    print("=== Step 7: Signing APK with Release Keystore ===")
    keystore = os.path.join(script_dir, "release.keystore")
    out_apk = os.path.join(script_dir, "DualMark_Studio.apk")
    root_apk = os.path.join(root_dir, "DualMark_Studio.apk")
    
    sign_cmd = f'"{apksigner}" sign --ks "{keystore}" --ks-pass pass:dualmark2026 --key-pass pass:dualmark2026 --ks-key-alias dualmark --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --out "{out_apk}" "{aligned_apk}"'
    run_cmd(sign_cmd)

    verify_cmd = f'"{apksigner}" verify --verbose "{out_apk}"'
    run_cmd(verify_cmd)

    shutil.copyfile(out_apk, root_apk)
    print(f"=== SUCCESS! Signed release APK generated: {out_apk} ({os.path.getsize(out_apk):,} bytes) ===")
    print(f"Copied to root: {root_apk}")

if __name__ == "__main__":
    build_apk()
