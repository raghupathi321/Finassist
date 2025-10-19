import os
import pandas as pd

data_folder = 'data'  # path to your CSV files

# List all CSV files
csv_files = [f for f in os.listdir(data_folder) if f.endswith('.csv')]

for file in csv_files:
    file_path = os.path.join(data_folder, file)
    try:
        df = pd.read_csv(file_path, nrows=0)  # read only the header
        print(f"\n{file}:")
        print(list(df.columns))
    except Exception as e:
        print(f"Error reading {file}: {e}")

