# Render Profiles

Production profiles map onto renderer presets with explicit dimensions:

| Profile    | Resolution | FPS | Notes                                                                      |
| ---------- | ---------- | --- | -------------------------------------------------------------------------- |
| `preview`  | 854×480    | 24  | Fast iteration / CI                                                        |
| `standard` | 1920×1080  | 24  | Default production draft                                                   |
| `high`     | 2560×1440  | 24  | Higher cost; allowed by default host limits                                |
| `ultra`    | 3840×2160  | 24  | **Hardware-dependent** — refused when above `CARTOON_MCP_MAX_WIDTH/HEIGHT` |

Configurable fields (via profile + job overrides): resolution, FPS, video/audio codecs, CRF/bitrate, container (`mp4` / `webm` / `pngSequence`), quality, frame range, audio/subtitles.

## Validation

`validateProductionProfile` compares profile dimensions to host limits. Ultra is refused with a clear message when the host cannot support 4K. Never claim 4K is operational on underpowered hardware.

Legacy renderer presets (`preview`, `standard`, `fullHd`, `high`, `ultraHd`) remain available for CLI and older MCP tools.
