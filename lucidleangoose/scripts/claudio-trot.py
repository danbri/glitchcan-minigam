"""Compute unloaded trot references with equal weight per dog.

Requires Python 3 and openpyxl. From pages/lucidleangoose, place the original
https://datacat.liverpool.ac.uk/3038/2/Data.zip at ../../canine-data/working-dogs.zip
and run python3 scripts/claudio-trot.py > docs/claudio-trot.json
"""

from collections import defaultdict
from hashlib import sha256
from io import BytesIO
import json
from math import isfinite
from pathlib import Path
from statistics import median
from zipfile import ZipFile

from openpyxl import load_workbook


ARCHIVE = Path(__file__).resolve().parents[3] / "canine-data" / "working-dogs.zip"
SHA256 = "6908b5871744fe66aa0327fa48563fa1e1b345abbc8a0b38830a5d31cc6e7467"
WORKBOOK = "Data_no_weight.xlsx"
MASS_KG = (12, 18)
SPEED_M_S = (1.8, 2.2)
COLUMNS = {
    "speed_m_s": "Speed",
    "cycle_s": "Cycle_time",
    "front_stride_m": "FL_stride_length",
    "rear_stride_m": "HL_stride_length",
    "front_duty": "FL_duty_factor",
    "rear_duty": "HL_duty_factor",
}


def trials():
    raw = ARCHIVE.read_bytes()
    if sha256(raw).hexdigest() != SHA256:
        raise SystemExit(f"Unexpected SHA-256 for {ARCHIVE}. Check the original Data.zip.")
    with ZipFile(BytesIO(raw)) as archive:
        book = load_workbook(BytesIO(archive.read(WORKBOOK)), read_only=True, data_only=True)
    try:
        rows = book["Sheet1"].values
        header = next(rows)
        for row in rows:
            record = dict(zip(header, row))
            if (MASS_KG[0] <= record["Body_mass"] <= MASS_KG[1]
                    and SPEED_M_S[0] <= record["Speed"] <= SPEED_M_S[1]):
                yield record
    finally:
        book.close()


def summarize(records):
    dogs = {}
    samples = {key: defaultdict(list) for key in (*COLUMNS, "stride_m")}
    for row in records:
        subject = row["Subject"]
        dog = dogs.setdefault(subject, {
            "breed": row["Breed"], "mass_kg": row["Body_mass"], "trials": 0,
        })
        dog["trials"] += 1
        # Some force-plate trials lack a duty factor on just one limb.
        values = {key: row[column] for key, column in COLUMNS.items()}
        values = {key: v for key, v in values.items()
                  if isinstance(v, (int, float)) and isfinite(v)}
        if "front_stride_m" in values and "rear_stride_m" in values:
            values["stride_m"] = (values["front_stride_m"] + values["rear_stride_m"]) / 2
        for key, value in values.items():
            samples[key][subject].append(value)

    metrics = {}
    for key, groups in samples.items():
        medians = [median(group) for group in groups.values()]
        metrics[key] = {
            "dogs": len(groups),
            "trials": sum(map(len, groups.values())),
            "median": round(median(medians), 9),
            "min": round(min(medians), 9),
            "max": round(max(medians), 9),
        }
    return {
        "source": {
            "credit": "James P. Charles et al. (2025). The biomechanics of working dog locomotion I: Steady-state trotting. University of Liverpool.",
            "doi": "https://doi.org/10.17638/datacat.liverpool.ac.uk/3038",
            "license": "https://creativecommons.org/licenses/by/4.0/",
            "archive": "https://datacat.liverpool.ac.uk/3038/2/Data.zip",
            "sha256": SHA256,
            "workbook": WORKBOOK,
            "sheet": "Sheet1",
        },
        "filters_inclusive": {"mass_kg": MASS_KG, "speed_m_s": SPEED_M_S},
        "method": "Each dog contributes its median of valid trials for each metric. The median, min and max describe those dog medians. Stride averages front and rear lengths within a trial. Duty is the fraction of the cycle in stance.",
        "dogs": len(dogs),
        "trials": sum(dog["trials"] for dog in dogs.values()),
        "metrics": metrics,
        "subjects": dict(sorted(dogs.items())),
    }


if __name__ == "__main__":
    print(json.dumps(summarize(trials()), indent=2, allow_nan=False))
