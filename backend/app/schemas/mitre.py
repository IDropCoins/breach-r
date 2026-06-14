from pydantic import BaseModel

class MitreTechniqueBase(BaseModel):
    technique_id: str
    tactic: str
    technique_name: str
    description: str | None = None
    url: str | None = None
    is_subtechnique: bool = False

class MitreTechniqueOut(MitreTechniqueBase):
    class Config:
        from_attributes = True
        
class MitreTacticGroup(BaseModel):
    tactic: str
    techniques: list[MitreTechniqueOut]
