#!/usr/bin/env python3
"""
Script to read JoeyBeanMeta.json and generate individual metadata files.
Each file will be named with its index and placed in the 'joeybeans' folder.
"""

import json
import os
from pathlib import Path

def main():
    # Define paths
    script_dir = Path(__file__).parent
    input_file = script_dir / "data" / "JoeyBeanMeta.json"
    output_dir = script_dir / "joeybeans"
    
    # Check if input file exists
    if not input_file.exists():
        print(f"Error: Input file {input_file} not found!")
        return
    
    # Create output directory if it doesn't exist
    output_dir.mkdir(exist_ok=True)
    print(f"Output directory: {output_dir}")
    
    # Read the JSON data
    try:
        with open(input_file, 'r', encoding='utf-8') as f:
            metadata_list = json.load(f)
        print(f"Loaded {len(metadata_list)} metadata entries")
    except json.JSONDecodeError as e:
        print(f"Error parsing JSON: {e}")
        return
    except Exception as e:
        print(f"Error reading file: {e}")
        return
    
    # Generate individual files
    for index, metadata in enumerate(metadata_list):
        output_file = output_dir / str(index)
        
        try:
            with open(output_file, 'w', encoding='utf-8') as f:
                json.dump(metadata, f, indent=2, ensure_ascii=False)
            
            if index % 1000 == 0:  # Progress indicator
                print(f"Generated {index + 1} files...")
                
        except Exception as e:
            print(f"Error writing file {output_file}: {e}")
            return
    
    print(f"Successfully generated {len(metadata_list)} files in {output_dir}")
    
    # Display some statistics
    if metadata_list:
        print("\nSample files created:")
        for i in range(min(5, len(metadata_list))):
            sample_file = output_dir / str(i)
            if sample_file.exists():
                print(f"  {sample_file}")

if __name__ == "__main__":
    main()