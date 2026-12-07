"""Build the Cloudflare Pages site or materialize the Python service."""
from pathlib import Path, PurePosixPath
import shutil
import sys
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
UI = (
    "GoGlobal V5.html", "campaign.css", "campaign-world.css", "campaign-ui.js", "campaign-scene.mjs", "goglobal-mark.png",
)


def unpack(prefix, destination):
    with ZipFile(HERE / "runtime.zip") as archive:
        for entry in archive.infolist():
            if entry.is_dir() or not entry.filename.startswith(prefix):
                continue
            name = PurePosixPath(entry.filename.removeprefix(prefix))
            if name.is_absolute() or ".." in name.parts:
                raise ValueError("Invalid archive path")
            target = destination / name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(archive.read(entry))


def static_files(play_directory, *, index_name):
    play_directory.mkdir(parents=True, exist_ok=True)
    for name in UI:
        shutil.copyfile(HERE / name, play_directory / (index_name if name.endswith(".html") else name))
    unpack("assets/", play_directory)


def pages():
    output = HERE / "public"
    static_files(output / "play", index_name="index.html")
    (output / "_redirects").write_text("/ /play/ 302\n", encoding="utf-8")
    (output / "_routes.json").write_text('{"version":1,"include":["/v1/training/*"],"exclude":[]}\n', encoding="utf-8")
    router = HERE / "functions" / "v1" / "training" / "[[route]].js"
    router.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(HERE / "proxy.mjs", router)


def engine(destination):
    play_directory = destination / "outputs" / "GoGlobal V5"
    static_files(play_directory, index_name="GoGlobal V5.html")
    shutil.copyfile(HERE / "campaign-coach.py", play_directory / "campaign-coach.py")
    shutil.copyfile(HERE / "market-trends.json", play_directory / "market-trends.json")
    shutil.copyfile(HERE / "refresh_trends.py", play_directory / "refresh_trends.py")
    shutil.copyfile(HERE / "zhihu_login.py", play_directory / "zhihu_login.py")
    unpack("engine/", destination / "experiments" / "goglobal-engine")


if __name__ == "__main__":
    if sys.argv[1:] == ["pages"]:
        pages()
    elif len(sys.argv) == 3 and sys.argv[1] == "engine":
        engine(Path(sys.argv[2]))
    else:
        raise SystemExit("Usage: python3 release.py {pages|engine DIRECTORY}")
