#!/usr/bin/env python3
"""Generate one self-contained animated trajectory simulation per module -> docs/videos/Module_XX_video.html
Run:  python3 scripts/build_videos.py
"""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "docs", "videos")
os.makedirs(OUT, exist_ok=True)

# slider pool: key -> (label, min, max, step, default, unit)
POOL = {
 "range":  ("Range noise (1σ)", 0, 5, 0.1, 1.0, "cm"),
 "angle":  ("Beam/encoder angle error", 0, 20, 0.5, 2.0, "mdeg"),
 "gnss":   ("GNSS position noise (1σ)", 0, 50, 1, 2.0, "cm"),
 "outage": ("GNSS outage length", 0, 60, 1, 0, "s"),
 "gyro":   ("Gyro bias (IMU grade)", 0, 100, 1, 1.0, "°/h"),
 "sync":   ("Timing error", 0, 20, 0.5, 0, "ms"),
 "lever":  ("Lever-arm error", 0, 30, 0.5, 0, "cm"),
 "bore":   ("Boresight error", 0, 50, 1, 0, "mdeg"),
 "slam":   ("SLAM / loop-closure correction", 0, 100, 1, 0, "%"),
 "speed":  ("Vehicle speed", 2, 20, 1, 8, "m/s"),
 "reach":  ("Scan range to target", 5, 100, 1, 30, "m"),
}

def S(key, label=None, default=None):
    d = {"key": key}
    if label: d["label"] = label
    if default is not None: d["def"] = default
    return d

M = [
 (1,"What Is LiDAR?",
  "Every point is range + angle + WHERE THE SENSOR WAS. A perfect laser on a wrong trajectory still gives a wrong map.",
  ["range","reach","gnss"],
  ["A LiDAR measures distance to a surface with light. That gives a point relative to the sensor, not to the world.",
   "To place the point in the world we add the trajectory: where the sensor was, and how it was pointing, at that instant.",
   "Raise GNSS noise: the sensor measures the same wall, but the wall ribbon smears. The trajectory sets the ceiling on accuracy."]),
 (2,"The Math Toolkit",
  "Vectors and rotations carry each point from the sensor to the world. Small trajectory errors are multiplied by the range.",
  ["angle","reach","gnss"],
  ["Points are vectors. Moving them between frames is a rotation plus a translation.",
   "The translation is the trajectory position. The rotation is the trajectory attitude.",
   "Lever effect: an angle error of 10 mdeg is only 0.3 cm at 30 m but 1.0 cm at 100 m. Push Scan range and watch."]),
 (3,"Measuring Distance with Light",
  "Range is precise to millimetres. The trajectory, not the ranging, is usually the larger error.",
  ["range","gnss","sync"],
  ["Time of flight: distance = c × t / 2. One nanosecond of timing is about 15 cm of range.",
   "Sensor range noise is usually 1-3 cm and does not grow with time.",
   "Compare: range noise makes the ribbon fuzzy, but trajectory error moves the whole ribbon. Slide each and compare."]),
 (4,"The Laser Beam and the Echo",
  "A beam has a footprint. Footprint size and echo choice add noise, but trajectory error still shifts every footprint.",
  ["range","reach","angle"],
  ["The beam widens with distance, so a point is an average over a footprint, not a perfect dot.",
   "Multiple echoes and edge hits add range noise (raise Range noise).",
   "Even a perfect echo is placed with the trajectory pose. Footprint error and trajectory error add together."]),
 (5,"From Angles and Distance to X, Y, Z",
  "x,y,z = f(range, azimuth, elevation) in the SENSOR frame. The trajectory then moves it into the map.",
  ["angle","reach","range"],
  ["Polar to Cartesian: x = r cos(el) cos(az), y = r cos(el) sin(az), z = r sin(el).",
   "That point lives in the scanner frame. Every pose in the trajectory re-places the scanner.",
   "Angular error scales with range. Raise Scan range with Angle error up and see the wall ribbon widen."]),
 (6,"Rotation, Pose and Frames",
  "A pose is the trajectory sample: position + orientation. Orientation error leans every point.",
  ["angle","bore","reach"],
  ["A pose = 3 position numbers + 3 attitude numbers (roll, pitch, yaw). The trajectory is a list of poses.",
   "Chain frames: sensor → vehicle → local → map. Each link must be right.",
   "Orientation errors act like a lever. Increase Boresight and Scan range, and the ribbon tilts away from the true wall."]),
 (7,"The IMU: Feeling Motion",
  "The IMU fills the trajectory between GNSS fixes. Its bias is the drift you see in an outage.",
  ["gyro","outage","speed"],
  ["Gyroscopes measure rotation rate and accelerometers measure specific force. Integrating them gives the trajectory.",
   "Integration accumulates error: bias → error grows as time squared. Start a GNSS outage.",
   "Raise gyro bias (cheaper IMU grade) and error blooms during the outage. Good IMU = good trajectory in tunnels."]),
 (8,"Timing, GNSS and Motion Compensation",
  "Position error from timing = speed × time error. Slow down or fix the clock.",
  ["sync","speed","gnss","outage"],
  ["Every point needs the correct timestamp so we can look up the correct pose.",
   "A timing error of 5 ms at 10 m/s places every point 5 cm along-track from where it should be.",
   "Raise Timing error and Speed together. Also try a GNSS outage to see motion compensation rely on the IMU alone."]),
 (9,"Lever Arm and Boresight Calibration",
  "Lever arm and boresight tie the scanner to the trajectory point. A calibration error is a systematic trajectory error.",
  ["lever","bore","reach"],
  ["The trajectory describes the IMU. The scanner sits somewhere else: the lever arm (offsets) and boresight (angles) bridge them.",
   "A 5 cm lever arm error on a turning vehicle moves points in a different direction each turn.",
   "Boresight scales with range. Raise Boresight and Scan range and compare to Lever arm."]),
 (10,"SLAM: Mapping While Finding Yourself",
  "SLAM builds the trajectory from the scans themselves. It fixes drift but can also add its own.",
  ["slam","gyro","outage"],
  ["SLAM estimates the pose by matching each scan to the map built so far, and updates the map with the new pose.",
   "With no GNSS, small errors in each step add up and the trajectory drifts.",
   "Raise SLAM correction with a long outage: the red trajectory pulls back onto the true path."]),
 (11,"Scan Matching: Fitting Clouds Together",
  "Scan matching aligns clouds to correct the trajectory step by step. Poor overlap gives a poor correction.",
  ["slam","range","outage"],
  ["ICP and NDT slide one scan onto another to find the best-fit pose change.",
   "Each match is a small correction to the trajectory, but each match also has its own error.",
   "Raise Range noise: matches get noisy. Raise SLAM correction: drift is pulled back but a noisy match leaves jitter."]),
 (12,"Factor Graphs and LIO-SAM",
  "A factor graph blends IMU, GNSS, scan-match and loop-closure into one best-fit trajectory.",
  ["gnss","gyro","slam","outage"],
  ["Each sensor gives a factor, a soft constraint on the trajectory. The solver finds the pose set that violates them least.",
   "GNSS pins the absolute position, IMU smooths motion, scan matching ties to local structure, loop closure ties the ends.",
   "Raise correction and watch drift fall. Raise GNSS noise: the graph trusts it less and error is smoothed."]),
 (13,"Control, Error Budgets and Accuracy Standards",
  "You prove trajectory accuracy with checkpoints. The wall ribbon is compared to a tolerance band.",
  ["gnss","slam","outage"],
  ["Accuracy standards (ASPRS) are tested against independent checkpoints, not against the scanner's own claims.",
   "The shaded band is the tolerance. Points outside are failures. Move the sliders until the run passes.",
   "Ground control and checkpoints are what expose a bad trajectory. Without them you cannot know."]),
 (14,"Error Propagation and Error Budgets",
  "Total error = root-sum-square of the parts. Find the biggest part and fix that first.",
  ["range","angle","gnss","sync","lever"],
  ["Independent errors combine in quadrature: total = √(a² + b² + c² + …).",
   "The biggest term dominates. Halving a small error barely helps.",
   "Set several sliders and watch the ribbon. The trajectory terms (GNSS, timing, lever arm) usually dominate range noise."]),
 (15,"Ouster OS0 Case Study: Errors and Resolution",
  "A wide-field sensor with cm-level range noise: the sensor is fine, the trajectory decides the final accuracy.",
  ["range","reach","slam"],
  ["The OS0 is a short-range, wide-view sensor, often paired with SLAM rather than a GNSS/INS.",
   "Range noise of a couple of cm sets the floor. Keep Scan range short.",
   "Without GNSS the accuracy comes from SLAM. Compare SLAM correction at 0% and 80% with the Gyro bias raised."]),
 (16,"Choosing an IMU: AHRS, GNSS/INS and Tactical",
  "IMU grade sets how fast the trajectory drifts when GNSS drops out.",
  ["gyro","outage","speed"],
  ["AHRS-grade ~ tens of °/h, GNSS/INS ~ a few °/h, tactical ~ 0.1 °/h or better.",
   "Drift grows with the SQUARE of outage time, so grade matters most in tunnels and urban canyons.",
   "Set Gyro bias to 30, 5 and 1 °/h, with a 30 s outage. Same path, very different trajectory."]),
 (17,"Survey-Grade Case Study: RIEGL VUX-240",
  "A survey-grade scanner pushes range noise to mm. The trajectory then becomes the ONLY meaningful error.",
  ["range","gnss","gyro","outage"],
  ["Survey-grade ranging is a few mm. Beam angles are very stable.",
   "At that level, GNSS/INS quality dominates. Set Range noise to 0.3 and keep GNSS at 2 cm.",
   "Now add a 20 s outage. The scanner didn't get worse, but the trajectory did. Add SLAM correction to recover."]),
 (18,"Processing, QA/QC and Deliverables",
  "Processing refines the trajectory (forward/backward smoothing), then QA/QC checks the result against control.",
  ["slam","gnss","outage"],
  ["Post-processing runs the solution forward and backward and combines them, which is better than real-time.",
   "QA/QC: compare to control and look for ghosting where passes disagree.",
   "Use SLAM correction as the processing step. The trajectory improves and the ribbon tightens inside the band."]),
 (19,"Florida Standards of Practice, FDOT and the New Datums",
  "Standards say what accuracy you must show and what datum the trajectory is in. A datum error is a trajectory error.",
  ["gnss","lever","slam"],
  ["Florida standards and FDOT guidelines set target accuracies and require checkpoint testing.",
   "The trajectory must be in the right datum and epoch. A wrong datum shifts everything.",
   "Treat the lever-arm slider as a stand-in for a systematic shift. Trajectory control must catch it."]),
 (20,"Professional Practice for LiDAR Surveys",
  "A professional signs for the trajectory accuracy: how it was produced and how it was verified.",
  ["gnss","outage","slam"],
  ["Professional practice: plan the run, check GNSS conditions, and document how you verified accuracy.",
   "Plan around outages. Add control, or reduce speed or add loops where GNSS is weak.",
   "Try a 45 s outage. Then raise SLAM correction. Document what you'd tell the client."]),
 (21,"Capstone and Sample Project Dataset",
  "Capstone: a 2 km trajectory with a GNSS outage, then checkpoints that prove (or disprove) the accuracy.",
  ["gnss","outage","gyro","slam","sync"],
  ["The sample trajectory has position, heading, standard deviations and a GNSS outage.",
   "Combine everything: choose IMU grade, outage length, timing and correction.",
   "Goal: keep the ribbon inside the tolerance band across the whole run, the way your checkpoint report must."]),
]

TEMPLATE = open(os.path.join(ROOT, "scripts", "video_template.html"), encoding="utf-8").read()

for n, title, link, keys, caps in M:
    sl = []
    for k in keys:
        lab, mn, mx, st, df, un = POOL[k]
        sl.append({"key": k, "label": lab, "min": mn, "max": mx, "step": st, "def": df, "unit": un})
    # defaults for sliders not shown
    hidden = {k: POOL[k][4] for k in POOL if k not in keys}
    # a sensible starting condition so the lesson is visible on first play
    start = {"outage": 25 if "outage" in keys and n in (7,10,11,12,16,17,18,20,21) else None}
    cfg = {"n": n, "title": title, "link": link, "caps": caps, "sliders": sl, "hidden": hidden}
    if start["outage"]:
        for s in sl:
            if s["key"] == "outage": s["def"] = start["outage"]
    html = (TEMPLATE.replace("__CFG__", json.dumps(cfg))
                    .replace("__TITLE__", f"Module {n}: {title}"))
    with open(os.path.join(OUT, f"Module_{n:02d}_video.html"), "w", encoding="utf-8") as f:
        f.write(html)
print("wrote", len(M), "videos to", OUT)
