
import csv
import io

from fastapi import APIRouter, UploadFile, File, HTTPException

router = APIRouter(prefix="/upload", tags=["CSV Upload"])

MAX_FILE_SIZE = 5 * 1024 * 1024


@router.post("/csv")
async def upload_csv(file: UploadFile = File(...)):

    # Check file extension
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a valid CSV file"
        )

    # Read uploaded file
    content = await file.read()

    # Check file size
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=400,
            detail="File size must not exceed 5 MB"
        )

    # Check empty file
    if not content:
        raise HTTPException(
            status_code=400,
            detail="Uploaded CSV file is empty"
        )

    try:
        decoded = content.decode("utf-8-sig")

        reader = csv.DictReader(io.StringIO(decoded))

        headers = reader.fieldnames

        # Validate headers
        if not headers or not any(h and h.strip() for h in headers):
            raise HTTPException(
                status_code=400,
                detail="CSV headers are missing"
            )

        headers = [h.strip() if h else "" for h in headers]

        if any(not h for h in headers):
            raise HTTPException(
                status_code=400,
                detail="CSV contains an empty column header"
            )

        if len(set(headers)) != len(headers):
            raise HTTPException(
                status_code=400,
                detail="CSV contains duplicate column headers"
            )

        rows = []

        for row in reader:

            # Reject extra values
            if None in row:
                raise HTTPException(
                    status_code=400,
                    detail="CSV contains extra values in a row"
                )

            rows.append({
                key: (value or "").strip()
                for key, value in row.items()
            })

        # Check employee records
        if not rows:
            raise HTTPException(
                status_code=400,
                detail="CSV does not contain any employee records"
            )

        # Return first 10 records for preview
        # Return all records for employee processing
        return {
            "filename": file.filename,
            "total_records": len(rows),
            "headers": headers,
            "preview": rows[:10],
            "rows": rows
        }

    except UnicodeDecodeError:
        raise HTTPException(
            status_code=400,
            detail="CSV must use UTF-8 encoding"
        )

    except csv.Error:
        raise HTTPException(
            status_code=400,
            detail="Invalid CSV format"
        )
