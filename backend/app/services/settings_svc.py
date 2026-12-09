from sqlalchemy.orm import Session

from app.models import LibrarySettings


def get_or_create_settings(db: Session) -> LibrarySettings:
    settings = db.query(LibrarySettings).first()
    if not settings:
        settings = LibrarySettings()
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings
