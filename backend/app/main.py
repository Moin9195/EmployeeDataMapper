
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from sqlalchemy import text

from app.database import engine, Base, get_db
from app.models import MappingConfiguration
from app.schemas import MappingCreate, MappingResponse
from app.routes.upload import router as upload_router
from app.routes.process import router as process_router

# Create database tables
Base.metadata.create_all(bind=engine)


# Create ONE FastAPI application
app = FastAPI(
    title="Dynamic Employee Data Mapper",
    description="Employee CSV Mapping and Validation API",
    version="1.0.0"
)


# Enable React frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Register CSV upload routes
app.include_router(upload_router)
app.include_router(process_router)

@app.get("/")
def home():
    return {
        "message": "Employee Data Mapper API is running"
    }


@app.get("/health")
def health_check():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "success",
            "database": "PostgreSQL connected"
        }

    except Exception as error:
        return {
            "status": "error",
            "message": str(error)
        }


# Save mapping configuration
@app.post(
    "/mappings",
    response_model=MappingResponse,
    status_code=201
)
def create_mapping(
    data: MappingCreate,
    db: Session = Depends(get_db)
):
    name = data.name.strip()

    if not name:
        raise HTTPException(
            status_code=400,
            detail="Mapping name cannot be empty"
        )

    new_mapping = MappingConfiguration(
        name=name,
        mapping=data.mapping
    )

    try:
        db.add(new_mapping)
        db.commit()
        db.refresh(new_mapping)

        return new_mapping

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="A mapping with this name already exists"
        )


# List saved configurations
@app.get(
    "/mappings",
    response_model=list[MappingResponse]
)
def get_mappings(db: Session = Depends(get_db)):

    return db.query(MappingConfiguration).order_by(
        MappingConfiguration.id.desc()
    ).all()


# Reload a particular configuration
@app.get(
    "/mappings/{mapping_id}",
    response_model=MappingResponse
)
def get_mapping(
    mapping_id: int,
    db: Session = Depends(get_db)
):
    mapping = db.query(MappingConfiguration).filter(
        MappingConfiguration.id == mapping_id
    ).first()

    if not mapping:
        raise HTTPException(
            status_code=404,
            detail="Mapping configuration not found"
        )

    return mapping
