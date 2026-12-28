<p align="center"><img src="docs/images/logo.png" alt="Prelight: test, compare, prompt, grade. For filmmakers. Local-first." width="640"></p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache%202.0-blue.svg" alt="License: Apache 2.0"></a>
  <a href="../../releases/latest"><img src="https://img.shields.io/github/v/release/wassermanproductions/prelight?label=download" alt="Latest release"></a>
  <img src="https://img.shields.io/badge/platforms-macOS%20·%20Windows%20·%20Linux-2f7bf6" alt="Platforms">
  <a href="https://ko-fi.com/samwasserman"><img src="https://img.shields.io/badge/Ko--fi-support%20Sam%20Wasserman-ff5e5b?logo=kofi&logoColor=white" alt="Support Sam Wasserman on Ko-fi"></a>
</p>

# Prelight

The look lab for filmmakers. Drop in a picture, try cameras, lenses, film stocks and grades on it, and pick with your eye. Then copy a prompt that asks an AI generator for that look, or put the grade on your clips in DaVinci Resolve.

It is named after the day a crew lights the set before the shoot, so the decisions are made before the clock is running. No account, no subscription, no telemetry.

**Created by [Sam Wasserman](https://wassermanproductions.com)**, writer/director, [Wasserman Productions](https://wassermanproductions.com) · [wasserman.ai](https://wasserman.ai). Released under the Apache License 2.0.

> ☕ **A little support goes a long way!** Prelight is created and
> maintained by **Sam Wasserman**. If you'd like to help Sam keep creating
> tools for filmmakers, you can support him at
> **[ko-fi.com/samwasserman](https://ko-fi.com/samwasserman)**.
> Donations are optional, but extremely helpful and appreciated.

Part of the [**Wasserman Filmmaker Suite**](https://github.com/wassermanproductions/wassermans-filmmaker-suite), alongside [Goldenrod](https://github.com/wassermanproductions/goldenrod), [Slate](https://github.com/wassermanproductions/slate), [Blockout](https://github.com/wassermanproductions/blockout), [Circle Take](https://github.com/wassermanproductions/circle-take), and more.

![A night exterior split between the original and the City night drive look](docs/images/hero.png)

## ⬇ Download

**macOS: paste one line, done.** Open Terminal (⌘-Space, type "Terminal") and paste:

```bash
curl -fsSL https://raw.githubusercontent.com/wassermanproductions/prelight/main/install.sh | bash
```

It downloads the latest universal build (Apple Silicon and Intel), installs it to Applications, and opens it. ([The script](install.sh) is short; read it if you like.)

| Platform | Download | After downloading |
|---|---|---|
| macOS (Apple Silicon & Intel) | [`Prelight-macOS-universal.dmg`](../../releases/latest/download/Prelight-macOS-universal.dmg) | See the unsigned-app note below |
| Windows | [`Prelight-Setup.exe`](../../releases/latest/download/Prelight-Setup.exe) | If SmartScreen appears, click **More info → Run anyway**. |
| Linux | [`Prelight-Linux-x86_64.AppImage`](../../releases/latest/download/Prelight-Linux-x86_64.AppImage) | `chmod +x` it, then run it. |

Portable builds are on the [Releases page](../../releases/latest).

<details>
<summary><b>Installing the macOS DMG by hand?</b></summary>

Browser downloads of apps that are not notarized by Apple are quarantined, and macOS may claim the app is "damaged." It isn't. Open the DMG, drag **Prelight** into **Applications**, then paste this into Terminal once:

```bash
xattr -cr "/Applications/Prelight.app"
```

</details>

## One frame, many films

Every picture below came out of Prelight. The left column is the untouched frame; the others are one click each.

![Four frames, each shown as shot and in two different looks](docs/images/samples.jpg)

## Screenshot tour

|  |  |
|---|---|
| ![Every look side by side on one frame](docs/images/wall.png) | ![Two unnamed versions of a frame](docs/images/blind.png) |
| **Test Wall**: a whole library side by side on your own picture. Circle the ones you like. | **Blind Test**: names hidden, two at a time. Your eye picks, then Prelight tells you what it was. |
| ![Colour wheels beside a graded frame](docs/images/grade.png) | ![A film stock compared with the original](docs/images/film.png) |
| **Grade**: wheels, log wheels, zones, curves, hue tools, selections and LUTs, with live scopes. | **Film**: negative, process and print, each with its own colour, grain and glow. |
| ![Step-by-step grading instructions with values](docs/images/davinci.png) | ![The About window](docs/images/about.png) |
| **DaVinci**: send the look to your timeline, or follow the exact steps by hand. | **About**: free, open source, and made by a filmmaker. |

## Features

### Test
- **Bring in any picture.** Drag it in, paste it, paste a web address, or choose a file. Short video clips work too.
- **41 cameras, 58 lenses, 42 film stocks**, 13 filters, 39 looks, and 18 complete recipes. Hover to preview, click to keep.
- **Lens character** you can push or pull: flares, bloom, halation, oval bokeh, swirl, soft edges, distortion, and depth.
- **Finish**: grain, dust, gate weave, light leaks, VHS, haze, and more.

### Compare
- **Split, side by side, Test Wall, and Blind Test.**
- **Takes** save a look. Circle the best and compare them.
- **Match a reference**: pull the tone and colour of another picture onto yours.

### Prompt
- **The words for your generator.** Wording for Midjourney, Gemini, GPT Image, FLUX, Seedream, Stable Diffusion, Veo, Runway, Kling, Seedance, Luma, Wan, and more.
- **Prompt, bullets, look only, avoid list, or JSON.** Use gear names, plain visual traits, or both.
- **Shot direction**: framing, angle, light, time of day, air, and composition.

### Grade
- **Primaries, log wheels, zones, curves, hue curves, channel mixer, split toning**, and shaped or keyed selections.
- **Waveform, parade, vectorscope, and histogram.**
- **Log footage** from ARRI, Sony, RED, Canon, Panasonic, Blackmagic, Apple, Fujifilm, and DJI.
- **Export** finished frames, look cards, contact sheets, `.cube` LUTs, CDL, and look files.

### Finish in DaVinci Resolve
- **Send it.** With Resolve Studio 21.2 or later on a Mac, Prelight puts the look on this clip, the selected clips, or the whole timeline. Your earlier grade is kept as its own version.
- **Let an agent do it.** Use your own Claude Code, Codex, or a local model through Ollama or LM Studio. Or use no agent at all.
- **Do it by hand.** Every step with the values for this look, on any computer.
- **Take the files**: a LUT, Fusion effects, written steps, and a reference frame.

## What works where

| | macOS | Windows | Linux |
|---|:---:|:---:|:---:|
| Testing, comparing, prompts, grading, exports | ✓ | ✓ | ✓ |
| DaVinci steps, LUTs, and Fusion files | ✓ | ✓ | ✓ |
| Sending straight to DaVinci Resolve | ✓ |  |  |
| HEIC, TIFF, PSD, and camera raw pictures | ✓ |  |  |

## How true are the looks?

They are simulations, shaped by published data and first-hand descriptions where those exist, and by reputation where they don't. Each item says which. They are not measured profiles of the real equipment.

A finished still already has a lens, a stock and a grade in it. Prelight adds character on top; it cannot take the old one away. Generators also read words in their own way, so treat a prompt as a strong start, not a guarantee.

## Agent control (MCP)

Any MCP client can read your saved look, list clips, apply the look in Resolve, check the result, and undo it. See [`agent/README.md`](agent/README.md).

## Privacy

Your pictures stay on your computer. Prelight goes online only to:

- check for a new version (you can turn this off in About), and open links you click
- fetch a picture when you paste a web address
- describe a frame, if you press **Describe with Claude**, which sends that frame to Claude
- work in Resolve through Claude Code or Codex, if you choose one. They receive the look, your project, timeline and clip names, and level readings. Frames are sent only if you turn that on.

A local model, or no agent, keeps all of that on your own computer or network.

## Build from source

```bash
npm install
npm run dev
```

`npm test` runs every test and needs Google Chrome. `npm run package:mac`, `package:win`, and `package:linux` write installers to `release/`. To run it in a browser instead of the desktop app, use `npm run serve` and open http://localhost:4646.

The [Usage Guide](docs/USAGE.md) covers the app in depth, and [ARCHITECTURE.md](docs/ARCHITECTURE.md) covers the code.

## Support

Using the app, sharing it, starring the repository, and contributing code all help. Thank you.

- [GitHub Sponsors](https://github.com/sponsors/wassermanproductions)
- [Ko-fi](https://ko-fi.com/samwasserman)

<sub>Camera, lens, film, software and AI model names belong to their owners, who are not connected with Prelight. The four sample stills are from <a href="https://github.com/wassermanproductions/wasserman-80s-horror-lora">Wasserman's 80s Horror LoRA</a>.</sub>
