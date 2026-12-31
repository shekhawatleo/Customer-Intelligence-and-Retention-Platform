def risk_band(p: float, low: float = 0.30, high: float = 0.60) -> str:
    if p < low:
        return "Low"
    if p < high:
        return "Medium"
    return "High"