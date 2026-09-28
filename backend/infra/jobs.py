"""Background-job boundary. Local mode is explicit; production should supply Redis/Celery/RQ adapter."""
import os
class JobQueue:
    def __init__(self): self.mode=os.getenv('JOB_QUEUE_MODE','inline')
    def enqueue(self, name, payload):
        if self.mode == 'inline': return {'queued': False, 'mode':'inline', 'name':name, 'payload':payload}
        return {'queued': True, 'mode':self.mode, 'name':name}
