#!/usr/bin/env python3
"""
Enhanced Student Schedule System - Data Processor v2.0
Complete rewrite from scratch to fix all processing issues
"""

import pandas as pd
import json
import re
from datetime import datetime, timedelta

class DataProcessorV2:
    def __init__(self):
        """Initialize the data processor"""
        print("Data Processor v2.0 - Complete Rebuild")
        print("=" * 60)
        
        # Initialize data containers
        self.students_data = []
        self.enrollment_data = []
        self.schedule_data = []
        self.classroom_data = {}
        
        # Time slot definitions (exact column mapping)
        self.time_slots = [
            # Column Index, Time Slot, Start Time, End Time
            (3, "08:00 AM- 09:30 AM", "08:00", "09:30"),
            (4, "10:00 AM - 11:30 AM", "10:00", "11:30"),
            (5, "12:00 PM - 1:30 PM", "12:00", "13:30"),
            # Column 6 is LUNCH - skip it
            (7, "02:30 PM - 04:00PM", "14:30", "16:00"),
            (8, "4:30PM - 06:00PM", "16:30", "18:00"),
            (9, "6:30 PM - 8:00PM", "18:30", "20:00"),
            (10, "8:30PM - 10:00 PM", "20:30", "22:00")
        ]
        
        print(f"Configured {len(self.time_slots)} time slots")
    
    def load_csv_files(self):
        """Load all CSV files"""
        print("Loading CSV files...")
        
        try:
            # Load students
            self.students_df = pd.read_csv('Student Information.csv')
            print(f"Loaded {len(self.students_df)} students")
            
            # Load enrollment
            self.enrollment_df = pd.read_csv('Student Enrollement.csv')
            print(f"Loaded enrollment data for {len(self.enrollment_df)} students")
            
            # Load classroom mapping
            self.classroom_df = pd.read_csv('Lecture Code & Classroom Details.csv')
            print(f"Loaded {len(self.classroom_df)} course-classroom mappings")
            
            # Load schedule
            self.schedule_df = pd.read_csv('Cleaned Schedule.csv')
            print(f"Loaded schedule with {len(self.schedule_df)} entries")
            
        except Exception as e:
            print(f"Error loading CSV files: {e}")
            raise
    
    def process_students(self):
        """Process student information"""
        print("Processing student data...")
        
        self.students_data = []
        for _, row in self.students_df.iterrows():
            student = {
                'roll_number': str(row['Roll Number']).strip(),
                'name': str(row['Name']).strip() if pd.notna(row['Name']) else '',
                'email': str(row['Mail ID']).strip() if pd.notna(row['Mail ID']) else ''
            }
            self.students_data.append(student)
        
        print(f"Processed {len(self.students_data)} students")
    
    def process_enrollment(self):
        """Process enrollment data with better section handling"""
        print("Processing enrollment data...")
        
        self.enrollment_data = []
        
        for _, row in self.enrollment_df.iterrows():
            roll_number = str(row['Registration ID']).strip()
            enrolled_courses = {}
            
            # Process each column (except Registration ID)
            for column in self.enrollment_df.columns[1:]:
                if pd.notna(row[column]) and row[column] == 1:
                    # Parse course-section format: "COURSECODE-Section Info"
                    if '-' in column:
                        course_code, section_info = column.split('-', 1)
                        course_code = course_code.strip()
                        section_info = section_info.strip()
                        
                        enrolled_courses[course_code] = {
                            'section': section_info,
                            'full_enrollment': column
                        }
            
            enrollment_record = {
                'roll_number': roll_number,
                'enrolled_courses': enrolled_courses
            }
            self.enrollment_data.append(enrollment_record)
        
        print(f"Processed enrollment for {len(self.enrollment_data)} students")
    
    def process_classrooms(self):
        """Process classroom mapping"""
        print("Processing classroom data...")
        
        self.classroom_data = {}
        
        for _, row in self.classroom_df.iterrows():
            course_code = str(row['LECTURE CODE']).strip()
            full_name = str(row['LECTURE Name']).strip()
            classroom = str(row['Classroom']).strip() if pd.notna(row['Classroom']) else 'TBA'
            
            self.classroom_data[course_code] = {
                'full_name': full_name,
                'classroom': classroom,
                'code': course_code
            }
        
        print(f"Processed {len(self.classroom_data)} course-classroom mappings")
    
    def parse_schedule_entry(self, entry):
        """Parse a single schedule entry with robust handling"""
        if not entry or pd.isna(entry) or str(entry).strip() == '':
            return None
        
        entry = str(entry).strip()
        
        # Handle lectures: LEC_COURSECODE-details
        if entry.startswith('LEC_'):
            # Remove LEC_ prefix
            content = entry[4:]
            
            # Split on first dash if it exists
            if '-' in content:
                course_code, details = content.split('-', 1)
            else:
                course_code = content
                details = ''
            
            course_code = course_code.strip()
            details = details.strip()
            
            # Get full name from classroom data
            full_name = self.classroom_data.get(course_code, {}).get('full_name', course_code)
            classroom = self.classroom_data.get(course_code, {}).get('classroom', 'TBA')
            
            return {
                'raw_entry': entry,
                'type': 'lecture',
                'subject': course_code,
                'details': details,
                'display': f"{full_name}" + (f" - {details}" if details else ""),
                'classroom': classroom
            }
        
        # Handle exams: EXAM_COURSECODE-details
        elif entry.startswith('EXAM_'):
            content = entry[5:]
            
            if '-' in content:
                course_code, details = content.split('-', 1)
            else:
                course_code = content
                details = ''
            
            course_code = course_code.strip()
            details = details.strip()
            
            full_name = self.classroom_data.get(course_code, {}).get('full_name', course_code)
            classroom = self.classroom_data.get(course_code, {}).get('classroom', 'TBA')
            
            return {
                'raw_entry': entry,
                'type': 'exam',
                'subject': course_code,
                'details': details,
                'display': f"Exam - {full_name}" + (f" - {details}" if details else ""),
                'classroom': classroom
            }
        
        # Handle events: Event_ or EVENT_
        elif entry.startswith('Event_') or entry.startswith('EVENT_'):
            prefix_len = 6 if entry.startswith('Event_') else 6
            event_name = entry[prefix_len:].replace('_', ' ').strip()
            
            return {
                'raw_entry': entry,
                'type': 'event',
                'subject': 'EVENT',
                'details': event_name,
                'display': event_name,
                'classroom': 'TBA'
            }
        
        # Handle unknown entries
        else:
            # Try to extract course code if possible
            course_match = re.search(r'([A-Z]+)', entry)
            if course_match:
                course_code = course_match.group(1)
                if course_code in self.classroom_data:
                    full_name = self.classroom_data[course_code]['full_name']
                    classroom = self.classroom_data[course_code]['classroom']
                    
                    return {
                        'raw_entry': entry,
                        'type': 'lecture',
                        'subject': course_code,
                        'details': entry.replace(course_code, '').strip('-').strip(),
                        'display': full_name,
                        'classroom': classroom
                    }
            
            return {
                'raw_entry': entry,
                'type': 'other',
                'subject': 'UNKNOWN',
                'details': entry,
                'display': entry,
                'classroom': 'TBA'
            }
    
    def process_schedule(self):
        """Process schedule data with correct column mapping"""
        print("Processing schedule data...")
        
        self.schedule_data = []
        current_date = None
        current_day = None
        
        for _, row in self.schedule_df.iterrows():
            # Check if this row contains a date
            date_cell = row.iloc[0]  # First column
            
            if pd.notna(date_cell) and str(date_cell).strip() != 'Date':
                try:
                    # Parse date
                    current_date = pd.to_datetime(date_cell).strftime('%Y-%m-%d')
                    current_day = str(row.iloc[1]).strip() if pd.notna(row.iloc[1]) else ''
                    # Don't continue - process this row for section data too
                except:
                    pass
            
            # Check if this row contains section data
            section_cell = row.iloc[2]  # Third column (Section)
            
            if current_date and pd.notna(section_cell) and str(section_cell).strip():
                section = str(section_cell).strip()
                
                # Create schedule entry
                schedule_entry = {
                    'date': current_date,
                    'day': current_day,
                    'section': section,
                    'classes': {}
                }
                
                # Process each time slot using exact column mapping
                for col_idx, time_slot, start_time, end_time in self.time_slots:
                    if col_idx < len(row):
                        cell_value = row.iloc[col_idx]
                        
                        if pd.notna(cell_value) and str(cell_value).strip():
                            class_info = self.parse_schedule_entry(str(cell_value).strip())
                            
                            if class_info:
                                schedule_entry['classes'][time_slot] = {
                                    'raw_entry': class_info['raw_entry'],
                                    'type': class_info['type'],
                                    'subject': class_info['subject'],
                                    'details': class_info['details'],
                                    'display': class_info['display'],
                                    'time_start': start_time,
                                    'time_end': end_time,
                                    'classroom': class_info['classroom']
                                }
                
                # Only add if it has classes
                if schedule_entry['classes']:
                    self.schedule_data.append(schedule_entry)
        
        print(f"Processed {len(self.schedule_data)} schedule entries")
    
    def save_json_files(self):
        """Save all processed data to JSON files"""
        print("Saving JSON files...")
        
        # Save students
        with open('processed_students.json', 'w', encoding='utf-8') as f:
            json.dump(self.students_data, f, indent=2, ensure_ascii=False)
        print("Saved processed_students.json")
        
        # Save enrollment
        with open('processed_enrollment.json', 'w', encoding='utf-8') as f:
            json.dump(self.enrollment_data, f, indent=2, ensure_ascii=False)
        print("Saved processed_enrollment.json")
        
        # Save classrooms
        with open('classroom_mapping.json', 'w', encoding='utf-8') as f:
            json.dump(self.classroom_data, f, indent=2, ensure_ascii=False)
        print("Saved classroom_mapping.json")
        
        # Save schedule
        with open('processed_schedule_with_classrooms.json', 'w', encoding='utf-8') as f:
            json.dump(self.schedule_data, f, indent=2, ensure_ascii=False)
        print("Saved processed_schedule_with_classrooms.json")
    
    def generate_summary(self):
        """Generate comprehensive summary"""
        print("\n" + "=" * 60)
        print("PROCESSING SUMMARY v2.0")
        print("=" * 60)
        
        # Count statistics
        lecture_count = 0
        exam_count = 0
        event_count = 0
        
        unique_dates = set()
        course_counts = {}
        
        for entry in self.schedule_data:
            unique_dates.add(entry['date'])
            for class_info in entry['classes'].values():
                if class_info['type'] == 'lecture':
                    lecture_count += 1
                    course = class_info['subject']
                    course_counts[course] = course_counts.get(course, 0) + 1
                elif class_info['type'] == 'exam':
                    exam_count += 1
                elif class_info['type'] == 'event':
                    event_count += 1
        
        print(f"Students: {len(self.students_data)}")
        print(f"Enrollment records: {len(self.enrollment_data)}")
        print(f"Course-classroom mappings: {len(self.classroom_data)}")
        print(f"Schedule entries: {len(self.schedule_data)}")
        print(f"Unique dates: {len(unique_dates)}")
        print(f"Total lectures: {lecture_count}")
        print(f"Total exams: {exam_count}")
        print(f"Total events: {event_count}")
        
        # Sample data
        if self.enrollment_data:
            sample_student = self.enrollment_data[0]
            print(f"\nSample enrollment:")
            print(f"  Student: {sample_student['roll_number']}")
            print(f"  Enrolled courses: {len(sample_student['enrolled_courses'])}")
            for i, (course, info) in enumerate(list(sample_student['enrolled_courses'].items())[:3]):
                print(f"    {course}: {info['section']}")
        
        # Find Sept 8 entries specifically
        sept_8_entries = [e for e in self.schedule_data if e['date'] == '2025-09-08']
        print(f"\nSeptember 8, 2025 schedule entries: {len(sept_8_entries)}")
        for entry in sept_8_entries:
            print(f"  {entry['section']}: {len(entry['classes'])} classes")
            if '8:30PM - 10:00 PM' in entry['classes']:
                class_info = entry['classes']['8:30PM - 10:00 PM']
                print(f"    8:30PM slot: {class_info['subject']} ({class_info['type']})")
        
        print("\n[OK] Data processing v2.0 completed successfully!")
        print("=" * 60)
    
    def run_processing(self):
        """Run the complete processing pipeline"""
        try:
            self.load_csv_files()
            self.process_students()
            self.process_enrollment()
            self.process_classrooms()
            self.process_schedule()
            self.save_json_files()
            self.generate_summary()
            
        except Exception as e:
            print(f"Error during processing: {e}")
            raise

def main():
    processor = DataProcessorV2()
    processor.run_processing()

if __name__ == "__main__":
    main()