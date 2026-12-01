
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Any

from app.services.employee_processor import process_employees

router = APIRouter(prefix="/process", tags=["Employee Processing"])


class ProcessRequest(BaseModel):
    rows: list[dict[str, Any]] = Field(min_length=1)
    mapping: dict[str, Any]


@router.post("/")
def process_employee_data(request: ProcessRequest):
    try:
        result = process_employees(
            rows=request.rows,
            mapping=request.mapping
        )
        return result

    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail=f"Unable to process employee data: {str(error)}"
        )
