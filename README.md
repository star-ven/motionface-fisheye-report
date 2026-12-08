# Fisheye report

A Remotion study of rounded screen distortion, gentle moiré and scan lines, edge falloff, and a marker that uncovers a phrase. The standalone version uses a newly drawn report surface. Every frame is deterministic.

## Preview and render

Use Node.js 22 or later and npm.

~~~sh
npm ci
npm run typecheck
npm run studio
npm run render -- FisheyeStudy out/fisheye-study.mp4
npm run render -- EpisodeData out/episode-data.mp4
~~~

Set REMOTION_BROWSER_EXECUTABLE to use a local Chrome installation.

## Applying the motion to reporting

- FisheyeStudy is 1080 × 1102 at 30 fps and holds the warped composition for the entire 61-frame study. The marker starts at 1.06 seconds.
- EpisodeData is a 231-frame portrait adaptation. The optical treatment decays over the first 0.90 seconds. The report stays fixed and the primary metric and its comparison appear at distinct voice cues.
- For earnings and official filings, apply the optical texture to a recreated context layer on entry. Present the actual filing page as a fixed evidence frame and place the marker over the specific row, preserving the period and basis.
- For KPI dashboards, the transition can introduce the chart before showing a legible value and scale. No external assets are needed for either composition.
