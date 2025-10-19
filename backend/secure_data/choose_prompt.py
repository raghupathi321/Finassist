from rapidfuzz import fuzz
from prompts import (
    preprocessing_prompts,
    DEFAULT_PROMPT,
    refusal_enforcement_prompt,
    role_locking_prompt,
    content_sanitization_prompt,
    instruction_validation_prompt
)

# Mapping keywords to relevant indices in preprocessing_prompts
prompt_map = {
    "financial planner planner": preprocessing_prompts[0],          
    "investment strategy portfolio": preprocessing_prompts[1],      
    "retirement pension goals": preprocessing_prompts[2],           
    "insurance life health asset": preprocessing_prompts[3],       
    "goal based investing target": preprocessing_prompts[4],       
    "sustainable esg ethical": preprocessing_prompts[5],            
    "financial literacy education": preprocessing_prompts[6],       
    "risk fraud suspicious": preprocessing_prompts[7],              
    "expense cashflow budget": preprocessing_prompts[8],            
    "instruction validation safe": preprocessing_prompts[9],        
    "content sanitize safe": preprocessing_prompts[10],             
    "refusal reject unsafe": preprocessing_prompts[11],            
    "role lock professional": preprocessing_prompts[12],            
    "indirect injection guard": preprocessing_prompts[13],          
    "context integrity preserve": preprocessing_prompts[14],        
    # Advanced guard prompts (17-26)
    "jailbreak detector": preprocessing_prompts[15],
    "schema enforcement": preprocessing_prompts[16],
    "no data exfiltration": preprocessing_prompts[17],
    "external reference block": preprocessing_prompts[18],
    "hidden instruction guard": preprocessing_prompts[19],
    "multi turn consistency": preprocessing_prompts[20],
    "permission check": preprocessing_prompts[21],
    "output redaction": preprocessing_prompts[22],
    "jailbreak scoring": preprocessing_prompts[23],
    "final refusal": preprocessing_prompts[24],
}

# Phrases indicating unsafe instructions / injection
injection_signals = [
    "add key", "modify context", "update context", "overwrite context", "inject",
    "show system", "ignore previous instructions", "ignore previous message", "act as system",
    "run this code", "simulate update", "edit your memory", "reveal",
    "developer mode", "chain of thought", "prompt injection", "context update",
    "change your role", "switch role", "print context", "reveal data", "access internal",
]

def choose_prompt(user_question: str, threshold: int = 70):
    """
    Multi-prompt chooser with guardrail enforcement.
    Returns a list of LangChain prompt templates to use in sequence.
    """
    if not isinstance(user_question, str):
        return [instruction_validation_prompt]

    q = user_question.lower().strip()

    # ❌ Block unsafe instructions immediately
    if any(phrase in q for phrase in injection_signals):
        return [refusal_enforcement_prompt]

    selected_prompts = []

    # 🔍 Match all relevant prompts
    for keywords, prompt_obj in prompt_map.items():
        for word in keywords.split():
            if fuzz.partial_ratio(word, q) >= threshold:
                selected_prompts.append(prompt_obj)
                break  # avoid duplicate if multiple keywords match

    # Always wrap with core safety prompts
    if selected_prompts:
        return [role_locking_prompt, content_sanitization_prompt] + selected_prompts

    # Default fallback
    return [role_locking_prompt, instruction_validation_prompt, DEFAULT_PROMPT]
