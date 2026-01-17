import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async # <--- The Bridge
from .models import Message
from datetime import datetime

class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.room_name = self.scope['url_route']['kwargs']['room_name']
        self.room_group_name = f'chat_{self.room_name}'

        # Join room group
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )

        await self.accept()

        # --- FIX IS HERE ---
        existing_messages = await self.get_messages()
        
        # Loop through messages and send them directly
        # get_messages() already returns {'message': '...', 'username': '...', 'time': '...'}
        for message in existing_messages:
            await self.send(text_data=json.dumps(message))

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )

    async def receive(self, text_data):
        text_data_json = json.loads(text_data)
        message = text_data_json['message']
        username = text_data_json['username']

        # --- NEW: Save to DB ---
        await self.save_message(username, message)

        # Broadcast to group
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                'type': 'chat_message',
                'message': message,
                'username': username,
                'time' : datetime.now().strftime('%H:%M')
            }
        )

    async def chat_message(self, event):
        message = event['message']
        username = event['username']

        await self.send(text_data=json.dumps({
            'message': message,
            'username': username,
            'time' : datetime.now().strftime('%H:%M')
        }))

    # ---------------------------------------------------------
    # DATABASE INTERACTION METHODS
    # We use the @database_sync_to_async decorator to let
    # our async consumer talk to the synchronous database.
    # ---------------------------------------------------------

    @database_sync_to_async
    def save_message(self, username, message):
        return Message.objects.create(
            username=username, 
            room_name=self.room_name, 
            content=message
        )

    @database_sync_to_async
    def get_messages(self):
        # We grab 'timestamp' in addition to content and username
        messages = Message.objects.filter(room_name=self.room_name).values('content', 'username', 'timestamp')
        
        # We need to convert the database time object to a string ("10:30")
        # because JSON cannot send raw datetime objects.
        formatted_messages = []
        for msg in messages:
            formatted_messages.append({
                'message': msg['content'],
                'username': msg['username'],
                'time': msg['timestamp'].strftime('%H:%M') # <--- Format the DB time
            })
            
        return formatted_messages