"""Global application state."""

import time
from collections import deque
from dataclasses import dataclass, field
from typing import Literal


@dataclass
class AppState:
    # Temperature ring buffer: last 60 seconds
    temp_history: deque = field(default_factory=lambda: deque(maxlen=60))

    # Current control state
    mode: Literal["auto", "manual", "game"] = "manual"
    fan: bool = False

    # Current temperature (latest reading)
    current_temp: float = 32.11

    def add_temperature(self, value: float) -> None:
        """Add a new temperature reading."""
        self.current_temp = value
        self.temp_history.append({
            "time": time.strftime("%H:%M:%S"),
            "temp": round(value, 2),
        })

    def get_history(self) -> list[dict]:
        """Return temperature history as a list."""
        return list(self.temp_history)

    def set_mode(self, mode: Literal["auto", "manual", "game"]) -> None:
        self.mode = mode

    def set_fan(self, on: bool) -> None:
        self.fan = on


# Global singleton
STATE = AppState()
