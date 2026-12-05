"""Check the write destinations of ordinary Studio commands."""
import os
from pathlib import Path


def output_in(directory, destination):
    target = Path(os.path.abspath(destination))
    if target == directory or not target.is_relative_to(directory):
        raise ValueError(f"Write the output inside {directory}")
    if target.resolve() != target:
        raise ValueError(f"Use an ordinary output path without links inside {directory}")
    return target


def managed_episode(studio, directory):
    queue = studio / "projects"
    episode = Path(os.path.abspath(directory))
    if episode.parent != queue or episode.resolve() != episode or not episode.is_dir():
        raise ValueError(f"Choose an existing episode directly inside {queue}, without links")
    return episode
