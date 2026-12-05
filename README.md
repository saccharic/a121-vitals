# a121-vitals

A121 Vitals는 Acconeer A121 레이더의 데이터를 재생하고, 심박수와 호흡수 추정 결과를 확인할 수 있는 오픈소스 웹 뷰어입니다. 기존 Acconeer사의 exploration tool에서는 제공하지 않는, 심박수 추정 기능을 A121 Vitals에서 제공합니다.

제가 직접 운영하는 웹사이트에서 별도 설치 없이 A121 Vitals의 모든 기능을 확인할 수 있습니다!
별도의 데이터가 없더라도, 기본 제공되는 샘플 데이터를 열어보고, A121 Vitals가 제공하는 여러 심박수 추정치와, 그 원리를 확인할 수 있습니다.

**[A121 Vitals 웹에서 체험하기](https://saccharic.com/projects/a121-vitals/)**

## Run the web viewer from a Git checkout

Clone the [GitHub repository](https://github.com/saccharic/a121-vitals).
On macOS or Linux, install Python 3.11+ with `venv` and `pip`, and Node.js 22.12+ with `npm`.
Run the launcher from the repository root.

```sh
bash run-local.sh
```

The launcher installs dependencies on first run and opens [127.0.0.1:8000](http://127.0.0.1:8000) by default. Press `Ctrl+C` to stop the server.

Open a bundled sample or load an A121 `.h5` or `.hdf5` recording up to 32 MiB. Heart-rate estimation requires at least 5 seconds of data and a median frame rate above 32 fps.

Breathing analysis uses the saved Acconeer settings when available. Compatible recordings without saved settings use Acconeer's defaults and the configured frame rate, or one derived from frame timestamps.

## Python package

The wheel and Python source distribution contain the recording inspection CLI and bundled samples.
Use the Git checkout above for the launcher and web interface.
After installing the Python package, inspect a local recording with the CLI.

```sh
a121-vitals inspect --json recording.h5
```

## Development checks

Run the [CI checks](.github/workflows/check.yml) locally with `uv` and `npm`.

```sh
uv sync --locked --all-extras
uv run --no-sync python -m unittest discover -s tests
bash -n run-local.sh
(cd frontend && npm ci && npm run format:check && npm run build)
```

## License

The project's original code, documentation, and [bundled radar recordings](src/a121_vitals/samples/README.md) use the [MIT License](LICENSE).

Acconeer Exploration Tool 7.18.2 licenses its Acconeer-authored code under [BSD-3-Clause-Clear](https://github.com/acconeer/acconeer-python-exploration/blob/v7.18.2/LICENSE.md). Its bundled FTDI drivers have a separate license at `acconeer/exptool/data/libft4222/LICENSE.txt`.

The viewer footer links to the browser build's `THIRD_PARTY_NOTICES.md`.
