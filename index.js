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

   while(true){
     const UserPrompt = readlineSync.question("How I Can Help you --> ");
     if(UserPrompt==="exit"){
        console.log("Goodbye 👋");
        break;
     }

    const prompt = `
You are an AI assistant.

You have 2 tools:

1. GetWeather(location,date)
2. GetNews(country,topic)

Rules:
1. Respond ONLY in JSON.
2. Detect whether user wants:
   - weather
   - news
   - normal chat
3. Extract city and date from user query.
4. If user asks current weather, use "today".
5. Future date format should be yyyy-mm-dd.
6. Use JavaScript Date.now() logic for future date understanding.
7. Do NOT predict dates randomly.
8. For news detect:
   - country
   - category/topic
9. Valid news categories:
   - business
   - technology
   - sports
   - health
   - science
   - entertainment
   - nation
   - world
   - general

If weather info is needed respond like:

{
  "action":"weather",
  "location":[
    {
      "city":"mumbai",
      "date":"today"
    }
  ]
}

If news info is needed respond like:

{
  "action":"news",
  "country":"in",
  "topic":"business"
}

If no tool is needed respond like:

{
  "action":"chat",
  "response":"Normal AI response"
}

After weather data is provided respond like:

{
  "action":"final",
  "response":"Mumbai ka weather abhi cloudy hai..."
}

After news data is provided respond like:

{
  "action":"final",
  "response":"India business news summary..."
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

        // Final response
        if(res.action==="final"){
        console.log("\n");
        console.log(res.response);
        break;
        }
       

        // Fetch weather
        if(res.action==="weather"){
        let data = await GetWeather(res.location);

        data = JSON.stringify(data);

        // Send weather data back
        history.push({
            role: "user",
            parts: [{ text: data }]
        });
        }

        else if(res.action==="news"){
            let data= await Getnews({
                country:res.country,
                topic:res.topic
            });

            data=JSON.stringify(data);
            //Send news data to Ai model

            history.push({
                role:"user",
                parts:[{text:data}]
            });
        }

        else if(res.action==="chat"){
            console.log("\n");
            console.log(res.response);
        }
    }
   }
}

chatting();

//Track News
async function Getnews(info){
    const data=await fetch(`https://gnews.io/api/v4/top-headlines?country=${info.country}&category=${info.topic}&lang=en&apikey=e24f99c80d977910c5afbd4154d00f5c`);
    const result=await data.json();
    return result;
}
