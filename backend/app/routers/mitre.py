from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from collections import defaultdict

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.mitre import MitreTechnique
from app.schemas.mitre import MitreTechniqueOut, MitreTacticGroup

router = APIRouter(prefix="/mitre", tags=["MITRE ATT&CK"])

@router.get("/techniques", response_model=list[MitreTechniqueOut])
async def get_all_techniques(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = select(MitreTechnique).order_by(MitreTechnique.technique_id.asc())
    res = await db.execute(query)
    return res.scalars().all()

@router.get("/matrix", response_model=list[MitreTacticGroup])
async def get_mitre_matrix(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = select(MitreTechnique).order_by(MitreTechnique.technique_id.asc())
    res = await db.execute(query)
    techniques = res.scalars().all()
    
    # Group by tactic
    tactic_groups = defaultdict(list)
    for tech in techniques:
        tactic_groups[tech.tactic].append(tech)
        
    # Order tactics logically (MITRE ATT&CK order)
    tactic_order = [
        "Reconnaissance", "Resource Development", "Initial Access", "Execution",
        "Persistence", "Privilege Escalation", "Defense Evasion", "Credential Access",
        "Discovery", "Lateral Movement", "Collection", "Command and Control",
        "Exfiltration", "Impact"
    ]
    
    result = []
    # Add ordered tactics
    for tactic in tactic_order:
        if tactic in tactic_groups:
            result.append(
                MitreTacticGroup(
                    tactic=tactic,
                    techniques=[MitreTechniqueOut.model_validate(t) for t in tactic_groups[tactic]]
                )
            )
            
    # Add any leftover tactics just in case
    for tactic, techs in tactic_groups.items():
        if tactic not in tactic_order:
            result.append(
                MitreTacticGroup(
                    tactic=tactic,
                    techniques=[MitreTechniqueOut.model_validate(t) for t in techs]
                )
            )
            
    return result

@router.get("/techniques/{technique_id}", response_model=MitreTechniqueOut)
async def get_technique_detail(
    technique_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    res = await db.execute(select(MitreTechnique).filter_by(technique_id=technique_id))
    tech = res.scalar_one_or_none()
    if not tech:
        raise HTTPException(status_code=404, detail="MITRE technique not found")
    return tech
