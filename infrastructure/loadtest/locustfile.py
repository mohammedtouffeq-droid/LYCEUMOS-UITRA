from locust import HttpUser,task,between
class EduCoreUser(HttpUser):
    wait_time=between(1,3)
    @task(4)
    def health(self): self.client.get('/health/live',name='health/live')
    @task(3)
    def curriculum(self): self.client.get('/api/curriculum/packs',name='curriculum/packs')
    @task(2)
    def metrics(self): self.client.get('/metrics',name='metrics')
