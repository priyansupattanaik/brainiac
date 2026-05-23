import os
import pandas as pd
import numpy as np
from pathlib import Path

# CRITICAL WINDOWS FIX: Force JAX to use CPU to prevent CUDA/TPU initialization errors
os.environ['JAX_PLATFORMS'] = 'cpu'

# Import timesfm after setting environment variables
import timesfm

def predict_activity():
    """
    Analyzes user interaction telemetry using Google's TimesFM model.
    Forecasts the expected activity volume for the next 24 hours.
    """
    base_dir = Path(__file__).parent.absolute()
    log_file = base_dir / "data" / "activity_log.csv"

    if not log_file.is_file():
        print("[WARNING] No telemetry data found. Run the telemetry logger first.")
        return None

    print("[SYSTEM] Processing telemetry data...")
    # Load data
    df = pd.read_csv(log_file)
    df['timestamp'] = pd.to_datetime(df['timestamp'])
    df.set_index('timestamp', inplace=True)
    
    # Resample data to hourly frequency and sum interactions
    hourly_data = df.resample('h').sum().fillna(0)
    
    # Extract the numerical time-series array
    time_series = hourly_data['interaction_count'].values.astype(np.float32)

    # TimesFM requires a minimum context to work well. Pad with zeros if new.
    min_context = 32
    if len(time_series) < min_context:
        print(f"[SYSTEM] Padding dataset (Current length: {len(time_series)}, Minimum: {min_context})")
        padding = np.zeros(min_context - len(time_series), dtype=np.float32)
        time_series = np.concatenate([padding, time_series])

    print("[SYSTEM] Initializing TimesFM Foundation Model (CPU Backend)...")
    # Initialize the architecture per Google Research specifications with Hparams and Checkpoint
    hparams = timesfm.TimesFmHparams(
        context_len=512,
        horizon_len=24,      # Predicting the next 24 hours
        input_patch_len=32,
        output_patch_len=128,
        num_layers=20,
        model_dims=1280,
        backend="cpu"        # Enforced for Windows stability
    )

    checkpoint = timesfm.TimesFmCheckpoint(
        huggingface_repo_id="google/timesfm-1.0-200m-pytorch"
    )

    tfm = timesfm.TimesFm(
        hparams=hparams,
        checkpoint=checkpoint
    )

    print("[SYSTEM] Executing 24-hour forecast inference...")
    # freq=[0] indicates a generic/hourly frequency configuration
    forecast_values, _ = tfm.forecast([time_series], freq=[0])

    # Extract the 24-hour array from the batch output
    predictions = forecast_values[0].tolist()
    
    # Clean up negative predictions (can happen in statistical forecasting)
    predictions = [max(0, round(val, 2)) for val in predictions]

    print("[SUCCESS] Forecast generated.")
    for hour, expected_pings in enumerate(predictions):
        if expected_pings > 0.5:
            print(f"  -> Hour +{hour + 1}: High probability of activity ({expected_pings} expected queries)")

    return predictions

if __name__ == "__main__":
    # Test the predictor standalone
    predict_activity()