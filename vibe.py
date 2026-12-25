"""Install one or more skills or run a demo in a new working directory."""
from pathlib import Path
import argparse
import os
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
STYLES = ("chalkboard", "sand-art", "newspaper", "papercut", "steampunk")
SCRIPTS = {"chalkboard": "lesson.cjs", "sand-art": "sand.cjs", "newspaper": "suez.cjs"}
BLENDER = {"papercut": ("theatre.py", "encode.cjs"), "steampunk": ("steam.py", "finish.cjs")}


def skill(name):
    return ROOT / "skills" / ("vibe-" + name)


def install(args):
    base = args.dest.expanduser().resolve()
    plan = [(skill(n), base / skill(n).name) for n in dict.fromkeys(args.names or STYLES)]
    for source, target in plan:
        if target.exists() or target.is_symlink():
            sys.exit(f"Already present, no files replaced: {target}")
        if (ROOT / "skills") in target.parents:
            sys.exit("Choose a destination outside the source skills folder.")
        if not (source / "SKILL.md").is_file():
            sys.exit(f"Missing source: {source}")
    for source, target in plan:
        shutil.copytree(source, target, ignore=shutil.ignore_patterns("node_modules", "__pycache__", "*.pyc"))
        print(target)


def demo(args):
    name = args.style
    target = args.out.expanduser().resolve()
    if target.exists() or target.is_symlink() or ROOT / "skills" in target.parents:
        sys.exit("Choose a new output folder outside skills/.")
    env = os.environ.copy()
    env["NODE_PATH"] = os.pathsep.join(filter(None, (str(ROOT / "node_modules"), env.get("NODE_PATH"))))
    blender = str(Path(args.blender).resolve()) if Path(args.blender).is_file() else args.blender
    needed = ["node"] + (["ffmpeg", "ffprobe"] if args.render else [])
    if name in BLENDER:
        needed.append(blender)
    for program in needed:
        if not shutil.which(program):
            sys.exit(f"Missing executable: {program}")
    subprocess.run(["node", "-e", "require('sharp')"], cwd=ROOT, env=env, check=True)
    shutil.copytree(skill(name) / "scripts", target)

    def run(*command):
        subprocess.run(command, cwd=target, env=env, check=True)

    if name in SCRIPTS:
        run("node", SCRIPTS[name], "render" if args.render else "test")
    else:
        scene, encoder = BLENDER[name]
        run(blender, "-b", "--factory-startup", "--python-exit-code", "1", "-P", scene,
            "--", "run" if args.render else "test")
        if args.render:
            run(blender, "-b", "--factory-startup", Path(scene).stem + ".blend",
                "--python-exit-code", "1", "-P", "verify.py")
            run("node", encoder, "run")
    if args.render:
        run("ffprobe", "-v", "error", "-show_entries",
            "stream=codec_name,width,height,nb_frames,duration,avg_frame_rate", "clip.mp4")
        run("ffmpeg", "-v", "error", "-xerror", "-i", "clip.mp4", "-f", "null", "-")
    elif not any(target.glob("*.png")):
        sys.exit("No preview frames generated.")
    print(target / "clip.mp4" if args.render else target)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_subparsers(dest="action", required=True)
    inst = actions.add_parser("install", help="Copy skills to Codex without replacing existing folders")
    inst.add_argument("names", nargs="*", metavar="STYLE", help=", ".join(STYLES) + " (default: all)")
    inst.add_argument("--dest", type=Path,
                      default=Path(os.getenv("CODEX_HOME") or Path.home() / ".codex") / "skills")
    ex = actions.add_parser("demo", help="Run a sample in a new folder")
    ex.add_argument("style", choices=STYLES)
    ex.add_argument("--out", type=Path, required=True)
    ex.add_argument("--render", action="store_true", help="Render the full clip instead of preview PNGs")
    ex.add_argument("--blender", default="blender", help="Blender executable name or path")
    args = parser.parse_args()
    if args.action == "install":
        if any(name not in STYLES for name in args.names):
            parser.error("Unknown style. Choose from " + ", ".join(STYLES))
        install(args)
    else:
        demo(args)


if __name__ == "__main__":
    main()
