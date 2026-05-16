import { GoogleGenerativeAI } from "@google/generative-ai";
import readlineSync from "readline-sync";
import dotenv from "dotenv";
dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.SECRET_KEY);

const history = [];

async function main() {

    const model = genAI.getGenerativeModel({
        model: "gemini-3.1-flash-lite-preview"
    });

    const res = await model.generateContent({
        contents: history
    });

    const data = await res.response.text();
    return data;
}

// Weather function
async function GetWeather(location) {

    const weatherInfo = [];

    for (const { city, date } of location) {

        let res;

        // Today's weather
        if (date.toLowerCase() === "today") {

            res = await fetch(
                `http://api.weatherapi.com/v1/current.json?key=b662dcaba9b14ba49b3183657251611&q=${city}&aqi=no`
            );

        }

        // Future weather
        else {

            res = await fetch(
                `http://api.weatherapi.com/v1/future.json?key=b662dcaba9b14ba49b3183657251611&q=${city}&dt=${date}`
            );
        }

        const data = await res.json();
        weatherInfo.push(data);
    }

    return weatherInfo;
}

async function chatting() {

    const UserPrompt = readlineSync.question("How I Can Help you --> ");

    const prompt = `
You are an AI weather assistant.

Rules:
1. Respond ONLY in JSON.
2. Extract city and date from user query.
3. If user asks current weather, use "today".
4. Future date format should be yyyy-mm-dd.

If weather info is needed:

{
  "weather_details_needed": true,
  "location": [
    {
      "city": "mumbai",
      "date": "today"
    }
  ]
}

After weather data is provided to you, respond like this:

{
  "weather_details_needed": false,
  "weather_report": "Bhai Mumbai ka weather mast hai..."
}

User Query: ${UserPrompt}
`;

    history.push({
        role: "user",
        parts: [{ text: prompt }]
    });

    while (true) {

        let res = await main();

        // Store model response
        history.push({
            role: "model",
            parts: [{ text: res }]
        });

        // Remove markdown if Gemini sends ```json
        res = res.replace(/^```json\s*|```$/g, "").trim();

        // Convert string -> object
        res = JSON.parse(res);

        // Final weather report
        if (res.weather_details_needed === false) {

            console.log("\n");
            console.log(res.weather_report);
            break;
        }

        // Fetch weather
        let data = await GetWeather(res.location);

        data = JSON.stringify(data);

        // Send weather data back
        history.push({
            role: "user",
            parts: [{ text: data }]
        });
    }
}

chatting();

