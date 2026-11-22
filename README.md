# a121-vitals

Replay Acconeer A121 Sparse IQ recordings in your browser and compare phase- and amplitude-based heart-rate estimates.

## Quick start

Requires macOS or Linux, Python 3.11+ with `venv` and `pip`, and Node.js 22.12+ with `npm`.

Run the launcher from the repository root.

```sh
bash run-local.sh
```

The launcher installs dependencies on the first run and opens the viewer at [127.0.0.1:8000](http://127.0.0.1:8000) by default. Press `Ctrl+C` to stop the server.

Open a bundled sample, or select or drop an A121 `.h5` or `.hdf5` recording up to 32 MiB. Heart-rate estimation requires at least 5 seconds of data and a median frame rate above 32 fps.

Breathing playback shows Acconeer's per-frame processor output using the saved Breathing settings. Compatible Sparse IQ recordings without those settings use Acconeer's defaults and the recorded sensor frame rate, or a rate derived from timestamps if needed.

## Development checks

Run the [CI checks](.github/workflows/check.yml) locally with `uv` and `npm`.

```sh
uv sync --locked --all-extras
uv run --no-sync python -m unittest discover -s tests
bash -n run-local.sh
(cd frontend && npm ci && npm run format:check && npm run build)
```

## License

The original project code, documentation, and [two bundled radar recordings](src/a121_vitals/samples/README.md) are licensed under the [MIT License](LICENSE).

The Python package uses Acconeer Exploration Tool 7.18.2 as a dependency. Acconeer-authored code is licensed under [BSD-3-Clause-Clear](https://github.com/acconeer/acconeer-python-exploration/blob/v7.18.2/LICENSE.md). The upstream package includes FTDI drivers with a separate license in `acconeer/exptool/data/libft4222/LICENSE.txt`. Preserve the upstream notices when redistributing an environment that includes those packages.

The browser build includes `THIRD_PARTY_NOTICES.md` with the licenses of its bundled dependencies. You can open it from the viewer footer.
