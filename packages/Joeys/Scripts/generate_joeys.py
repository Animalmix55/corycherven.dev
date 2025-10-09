#!/usr/bin/env python3
"""
Script to read JoeyMeta.json and JoeyImageMap.json to generate individual metadata files.
Each file will be named with its index and placed in the 'joeys' folder.
Combines metadata with IPFS CIDs and filters attributes to only keep required fields.
"""

import json
import os
from pathlib import Path

def filter_attributes(attributes):
    """
    Filter attributes to only keep trait_type, display_type (if present), and value.
    """
    filtered = []
    for attr in attributes:
        filtered_attr = {
            "trait_type": attr.get("trait_type"),
            "value": attr.get("value")
        }
        
        # Only include display_type if it exists
        if "display_type" in attr:
            filtered_attr["display_type"] = attr["display_type"]
        
        filtered.append(filtered_attr)
    
    return filtered

def main():
    # Define paths
    script_dir = Path(__file__).parent
    joey_meta_file = script_dir / "data" / "JoeyMeta.json"
    image_map_file = script_dir / "data" / "JoeyImageMap.json"
    output_dir = script_dir / "joeys"
    
    # Check if input files exist
    if not joey_meta_file.exists():
        print(f"Error: Input file {joey_meta_file} not found!")
        return
        
    if not image_map_file.exists():
        print(f"Error: Input file {image_map_file} not found!")
        return
    
    # Create output directory if it doesn't exist
    output_dir.mkdir(exist_ok=True)
    print(f"Output directory: {output_dir}")
    
    # Read the image mapping
    try:
        with open(image_map_file, 'r', encoding='utf-8') as f:
            image_map = json.load(f)
        print(f"Loaded {len(image_map)} image mappings")
    except json.JSONDecodeError as e:
        print(f"Error parsing image map JSON: {e}")
        return
    except Exception as e:
        print(f"Error reading image map file: {e}")
        return
    
    # Read the Joey metadata
    try:
        with open(joey_meta_file, 'r', encoding='utf-8') as f:
            joey_metadata_list = json.load(f)
        print(f"Loaded {len(joey_metadata_list)} Joey metadata entries")
    except json.JSONDecodeError as e:
        print(f"Error parsing Joey metadata JSON: {e}")
        return
    except Exception as e:
        print(f"Error reading Joey metadata file: {e}")
        return
    
    # Generate individual files
    for index, joey_data in enumerate(joey_metadata_list):
        # Create the processed metadata
        processed_metadata = {
            "name": joey_data.get("name"),
            "external_url": joey_data.get("external_url"),
            "attributes": filter_attributes(joey_data.get("attributes", []))
        }
        
        # Add IPFS CID if available in the mapping
        index_str = str(index)
        if index_str in image_map:
            processed_metadata["ipfsCid"] = image_map[index_str]
        else:
            print(f"Warning: No IPFS CID found for index {index}")
        
        # Write the file
        output_file = output_dir / str(index)
        
        try:
            with open(output_file, 'w', encoding='utf-8') as f:
                json.dump(processed_metadata, f, indent=2, ensure_ascii=False)
            
            if index % 1000 == 0:  # Progress indicator
                print(f"Generated {index + 1} files...")
                
        except Exception as e:
            print(f"Error writing file {output_file}: {e}")
            return
    
    print(f"Successfully generated {len(joey_metadata_list)} files in {output_dir}")
    
    # Display some statistics
    if joey_metadata_list:
        print("\nSample files created:")
        for i in range(min(5, len(joey_metadata_list))):
            sample_file = output_dir / str(i)
            if sample_file.exists():
                print(f"  {sample_file}")
        
        # Show summary of missing IPFS CIDs
        missing_cids = []
        for index in range(len(joey_metadata_list)):
            if str(index) not in image_map:
                missing_cids.append(index)
        
        if missing_cids:
            print(f"\nWarning: {len(missing_cids)} entries are missing IPFS CIDs")
            if len(missing_cids) <= 10:
                print(f"Missing CIDs for indices: {missing_cids}")
            else:
                print(f"First 10 missing CIDs for indices: {missing_cids[:10]}...")
        else:
            print("\nAll entries have IPFS CIDs ✓")

if __name__ == "__main__":
    main()