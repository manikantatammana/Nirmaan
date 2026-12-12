from google import genai
from google.genai.errors import APIError
from fastapi import HTTPException
from app.config import settings

client = genai.Client(
    api_key=settings.GEMINI_API_KEY
)


def generate_ai_response(prompt):
    try:
        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=prompt
        )

        if not response.text:
            raise HTTPException(502, "Empty AI response")

        return response.text

    except errors.APIError as e:
        print("Gemini API Error:", e)
        raise HTTPException(
            503, "AI service temporarily unavailable"
        )