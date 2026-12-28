# Using Prelight

## Start with a picture

Drop a picture anywhere, paste one, paste a web address, or press **Choose files** on the Frame page. JPEG, PNG, WebP and AVIF work everywhere. HEIC, TIFF, PSD and camera raw need a Mac. Short video clips can be scrubbed, played and graded, but not exported as video.

Seven sample frames are built in: a gas station, a moonlit dock, a neon chapel, a mall, a colour chart room, a night street and a desert.

If the picture is log footage, choose its camera format on the Frame page first.

## Try things

Work down the left side: Lens, Camera, Film, Look, Grade, Finish. Point at a card to preview it. Click to keep it. Double-click a slider to reset it.

**Look > Whole recipes** sets the camera, lens, film and look together. It is the fastest way to begin.

## Compare

| View | Key | Use it to |
|---|---|---|
| Single | `V` | See the look large. Hold `\` for the original. |
| Split | `S` | Drag a line between two versions. |
| Side by side | `D` | See both whole. |
| Test Wall | `W` | See a whole library on your picture. |
| Blind Test | `B` | Choose without seeing names. |

`T` saves a take. `P` copies the prompt. `←` and `→` step through options. `F` hides the controls. `?` lists every shortcut.

## Get the prompt

The right side writes as you work. Pick your generator, say what happens in the shot, and copy. **Bullets** suits a shot list. **Look only** leaves out the subject. **Avoid** is for generators with a negative prompt.

**Gear and traits** uses equipment names and what they look like. If a generator ignores names or refuses them, switch to traits only.

## Grade in DaVinci Resolve

Open the DaVinci page, or press **Grade this look in DaVinci** under the prompt.

### Send (Mac, Resolve Studio 21.2 or later)

Open Resolve on a timeline. Choose who does it: Claude Code, Codex, a local model, or no agent. Choose the clips and press Send. Agents can use only Prelight's own tools: read the look, list clips, apply, check, undo.

- The colour is a LUT on the clip's last node, inside a new grade version. Your earlier version is kept.
- Glow, lens effects and grain are built in Fusion and are close, not identical. **Undo Prelight on this timeline** removes both.
- If a large clip stutters, choose Playback, Render Cache, Smart in Resolve. Exports are not affected.
- A clip whose last node already has a LUT or effect is skipped. Add an empty node at the end (Option+S) and send again.
- A clip that already has Fusion work gets the colour only.
- In a colour-managed project, turn on Bypass Color Management for the clips first. Prelight will ask.
- LUTs are saved in Resolve's LUT folder, under `Prelight`. Keep them, because graded clips point to them.

### By hand

Every step with values for this look: curves, saturation, hue changes, then glow, lens effects and grain. It also lists what cannot be carried over, such as distortion, oval bokeh, dust and gate weave.

### Files

A LUT, Fusion effects, the steps as text, and a reference frame to wipe against.

## Good to know

- Focal length is shown as a crop. It cannot change perspective or real depth of field.
- LUTs carry colour only. Glow, flares, grain, vignette and shaped selections are left out.
- Your pictures, takes and settings are stored on this computer, and are still there the next time you open Prelight.
