
import { GoogleGenAI } from "@google/genai";
import { Booking } from "../types";

export const GeminiService = {
  analyzeIssue: async (issue: string): Promise<string> => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Analyze this IT issue from a student and provide a concise 1-sentence summary and a suggested technical category (e.g., Software, Hardware, Network, Account). Issue: "${issue}"`,
        config: {
          temperature: 0.7,
        }
      });
      return response.text || "No analysis available.";
    } catch (error) {
      console.error("Gemini analysis failed:", error);
      return "Unable to analyze at this time.";
    }
  },

  generateNotificationEmail: async (booking: Booking): Promise<{ subject: string; body: string }> => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `
        You are an automated notification system for the PLMGSS IT Support Booking Portal.
        Generate a professional email notification for an IT consultant (Mr. Glayen Chua) regarding a new booking.
        
        Details:
        - Student Name: ${booking.studentName}
        - Class/Dept: ${booking.studentClass}
        - Student Email: ${booking.studentEmail}
        - Date: ${booking.date}
        - Time: ${booking.startTime} to ${booking.endTime}
        - Issue Description: ${booking.issue}
        ${booking.analysis ? `- AI Analysis: ${booking.analysis}` : ''}

        Return the response in this exact format:
        Subject: [New Booking] - Your Subject Line
        Body: Your professional email body content
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: { temperature: 0.5 }
      });

      const text = response.text || "";
      const subjectLine = text.split('\n').find(l => l.startsWith('Subject:')) || "Subject: New IT Consultation Booking";
      const bodyText = text.substring(text.indexOf('Body:') + 5).trim();

      return {
        subject: subjectLine.replace('Subject:', '').trim(),
        body: bodyText || text
      };
    } catch (error) {
      console.error("Failed to generate notification email:", error);
      return {
        subject: `New Booking: ${booking.studentName}`,
        body: `A new booking has been made for ${booking.date} at ${booking.startTime}. Issue: ${booking.issue}`
      };
    }
  }
};
