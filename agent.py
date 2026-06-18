import boto3

# Initialize Bedrock
bedrock = boto3.client(service_name='bedrock-runtime', region_name='us-east-1')
model_id = 'anthropic.claude-haiku-4-5-20251001-v1:0'   

def start_chat():
    print("🤖 AI Chatbot Initialized! (Type 'quit' to stop)")
    print("-" * 50)
    
    # This list acts as the chatbot's memory
    conversation_history = []
    
    # The while loop keeps the chat running continuously
    while True:
        # 1. Get your input
        user_input = input("\nYou: ")
        
        if user_input.lower() in ['quit', 'exit']:
            print("Ending chat. Goodbye!")
            break
            
        # 2. Add your new message to the history
        conversation_history.append({
            "role": "user",
            "content": [{"text": user_input}]
        })
        
        try:
            # 3. Send the ENTIRE conversation history to Bedrock so it remembers the context
            response = bedrock.converse(
                modelId=model_id,
                messages=conversation_history
            )
            
            # 4. Extract the AI's response
            ai_message = response['output']['message']
            ai_text = ai_message['content'][0]['text']
            
            print(f"\nBot: {ai_text}")
            
            # 5. Add the AI's response to the history so it remembers what it just said!
            conversation_history.append(ai_message)
            
        except Exception as e:
            print(f"\nError: {e}")

# Run the chatbot
if __name__ == "__main__":
    start_chat()