-- Add progress_percentage column to projects table
-- This will allow storing and editing project progress

ALTER TABLE projects 
ADD COLUMN progress_percentage INTEGER DEFAULT 0 CHECK (progress_percentage >= 0 AND progress_percentage <= 100);

-- Add a comment to document the column
COMMENT ON COLUMN projects.progress_percentage IS 'Project completion percentage (0-100)';

-- Update existing projects to have a default progress based on status
-- Using ranges for more flexible progress tracking
UPDATE projects 
SET progress_percentage = 
  CASE 
    WHEN status = 'planning' THEN 10
    WHEN status = 'in_progress' THEN 50
    WHEN status = 'on_hold' THEN 35
    WHEN status = 'completed' THEN 100
    WHEN status = 'cancelled' THEN 0
    ELSE 0
  END
WHERE progress_percentage IS NULL;

-- Create a function to get project phase based on progress percentage
CREATE OR REPLACE FUNCTION get_project_phase(progress INTEGER)
RETURNS TEXT AS $$
BEGIN
  RETURN CASE
    WHEN progress BETWEEN 0 AND 15 THEN 'Planning'
    WHEN progress BETWEEN 16 AND 74 THEN 'In Progress'
    WHEN progress BETWEEN 75 AND 85 THEN 'Finalizing Project'
    WHEN progress BETWEEN 86 AND 99 THEN 'Final Inspection'
    WHEN progress = 100 THEN 'Completed'
    ELSE 'Unknown'
  END;
END;
$$ LANGUAGE plpgsql;

-- Create a view that shows projects with their current phase
CREATE OR REPLACE VIEW projects_with_phases AS
SELECT 
  *,
  get_project_phase(progress_percentage) as current_phase
FROM projects;

-- Verify the column was added
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_name = 'projects' AND column_name = 'progress_percentage';

-- Show the new view
SELECT * FROM projects_with_phases LIMIT 5;
