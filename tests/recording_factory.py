"""Create synthetic recordings for tests with the Acconeer mock client."""

from acconeer.exptool import a121


def write_recording(path, sessions):
    client = a121.Client.open(mock=True)
    recorder = a121.H5Recorder(path, client)
    try:
        for config, frame_count in sessions:
            client.setup_session(config)
            client.start_session()
            for _ in range(frame_count):
                client.get_next()
            client.stop_session()
    finally:
        recorder.close()
        client.close()
