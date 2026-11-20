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

## Development checks

Run the [CI checks](.github/workflows/check.yml) locally with `uv` and `npm`.

```sh
uv sync --locked --all-extras
uv run --no-sync python -m unittest discover -s tests
bash -n run-local.sh
(cd frontend && npm ci && npm run format:check && npm run build)
```

## License

[MIT](LICENSE). The Acconeer Exploration Tool uses [BSD-3-Clause-Clear](https://github.com/acconeer/acconeer-python-exploration/blob/master/LICENSE.md).
