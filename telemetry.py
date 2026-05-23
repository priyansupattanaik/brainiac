import os
import csv
from datetime import datetime
from pathlib import Path

def log_interaction():
    """
    Records the timestamp of a user interaction.
    This generates the time-series dataset required by Google's TimesFM.
    """
    base_dir = Path(__file__).parent.absolute()
    data_dir = base_dir / "data"
    log_file = data_dir / "activity_log.csv"
    
    # Ensure directory exists
    data_dir.mkdir(parents=True, exist_ok=True)
    
    # Check if file exists to write headers
    file_exists = log_file.is_file()
    
    # Log current UTC time in ISO format
    current_time = datetime.utcnow().isoformat()
    
    with open(log_file, mode='a', newline='') as file:
        writer = csv.writer(file)
        if not file_exists:
            writer.writerow(['timestamp', 'interaction_count'])
        
        # Log 1 interaction
        writer.writerow([current_time, 1])
        
    print(f"[TELEMETRY] Logged interaction at {current_time}")

if __name__ == "__main__":
    log_interaction()