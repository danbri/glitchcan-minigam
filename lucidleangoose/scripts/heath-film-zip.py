"""Build the small iOS downloads without repacking the older film library."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo

folder = Path(__file__).resolve().parents[1] / "docs/studies/picture-house"
ankle = ["tendon.mp4", "heel-response.mp4"]


def package(name, films):
    with ZipFile(folder / name, "w") as out:
        for film in films:
            out.writestr(ZipInfo(film), (folder / film).read_bytes())
    with ZipFile(folder / name) as saved:
        assert saved.namelist() == films
        for film in films:
            assert saved.read(film) == (folder / film).read_bytes()


package("ankle-films.zip", ankle)
package("walks.zip", ["titan-walk.mp4", *ankle])
