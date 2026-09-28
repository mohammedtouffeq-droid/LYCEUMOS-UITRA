from fastapi import APIRouter

router = APIRouter(prefix='/api/billing', tags=['billing'])

PLANS = [
    {
        'id': 'free',
        'name': 'Universal Scholar (100% Free)',
        'price_inr': 0,
        'billing': 'none',
        'features': [
            'All 23 international curricula',
            'Full AI multimodal tutors & vision solver',
            'Live classrooms & collaborative study rooms',
            'Deterministic accuracy engine',
            'Zero commercial paywalls · 100% accessible'
        ]
    },
    {
        'id': 'patron_supporter',
        'name': 'Patron: Knowledge Supporter',
        'price_inr': 100,
        'billing': 'monthly',
        'features': [
            'Voluntary server & inference grant',
            'Silver Patron badge on public profile',
            'Sponsors compute for underprivileged learners',
            'Full access to all Lyceum tools'
        ]
    },
    {
        'id': 'patron_scholar',
        'name': 'Patron: Scholar Guardian',
        'price_inr': 500,
        'billing': 'monthly',
        'features': [
            'Sponsor rural connectivity & inference',
            'Gold Patron badge on public profile',
            'Listed on Lyceum Global Wall of Gratitude',
            'Full access to all Lyceum tools'
        ]
    },
    {
        'id': 'patron_guardian',
        'name': 'Patron: Pillar of Education',
        'price_inr': 1500,
        'billing': 'monthly',
        'features': [
            'Endows open-access classroom infrastructure',
            'Platinum Guardian badge on public profile',
            'Advisory input on open education roadmaps',
            'Full access to all Lyceum tools'
        ]
    },
    {
        'id': 'school',
        'name': 'Institutional & School Grant',
        'price': 0,
        'features': [
            '100% Free for nonprofit schools and educators',
            'Institution dashboard & teacher portal',
            'Bulk student onboarding & offline packages',
            'Curriculum standards export'
        ],
        'sales_required': False
    }
]

@router.get('/plans')
def plans():
    return {
        'currency': 'INR',
        'plans': PLANS,
        'philosophy': 'Lyceum is 100% free for students worldwide. All funding is through voluntary patron contributions.',
        'note': 'Lyceum has no paywalled learning features. Patrons voluntarily sustain server inference and infrastructure.'
    }
