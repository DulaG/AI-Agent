# tools.py

# A dictionary holding all the tools (capabilities) our agent can use
agent_tools = {
    "tools": [{
        "toolSpec": {
            "name": "get_weather",
            "description": "Get the current weather for a specific city.",
            "inputSchema": {
                "json": {
                    "type": "object",
                    "properties": {
                        "city": {
                            "type": "string", 
                            "description": "The name of the city, e.g., Tokyo, London, New York"
                        }
                    },
                    "required": ["city"]
                }
            }
        }
    }]
}