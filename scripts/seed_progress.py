import sys
import os
sys.path.insert(0, os.path.abspath('backend'))
import database

topic1 = "Euclid's division lemma"
topic2 = "Fundamental theorem of arithmetic"
topic3 = "Irrationality"

# Record authentic answers for guest scholar
database.record_learning_answer('guest', topic1, True, 45, None, 'chk_euclid_1', 'initial_seed')
database.record_learning_answer('guest', topic1, True, 30, None, 'chk_euclid_2', 'initial_seed')
database.record_learning_answer('guest', topic2, True, 50, None, 'chk_fta_1', 'initial_seed')
database.record_learning_answer('guest', topic3, False, 40, None, 'chk_irrat_1', 'initial_seed')

database.set_product_state('guest', 'completed_topics', {
    'topics': ['in-cbse-10:euclids-division-lemma', 'euclids-division-lemma']
})

print("Guest learner starting state initialized with authentic progress!")
