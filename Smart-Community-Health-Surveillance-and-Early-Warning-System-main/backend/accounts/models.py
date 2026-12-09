import uuid
from django.contrib.auth.models import AbstractUser
from django.db import models


class UserRole(models.TextChoices):
    ADMIN = 'ADMIN', 'System Administrator'
    ASHA_WORKER = 'ASHA_WORKER', 'ASHA Worker (Community Surveillance)'
    HEALTH_OFFICER = 'HEALTH_OFFICER', 'Health Officer / Epidemiologist'


class User(AbstractUser):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    role = models.CharField(
        max_length=25,
        choices=UserRole.choices,
        default=UserRole.ASHA_WORKER,
        help_text="Role determining access permissions in the surveillance system"
    )
    phone_number = models.CharField(max_length=20, blank=True, null=True)
    employee_id = models.CharField(max_length=50, blank=True, null=True, unique=True)
    
    # Geographic / Institutional Assignment
    assigned_village = models.ForeignKey(
        'locations.Village',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_ashas',
        help_text="Primary village assigned to this ASHA worker"
    )
    assigned_phc = models.ForeignKey(
        'locations.PrimaryHealthCenter',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='health_officers',
        help_text="PHC / CHC facility assigned to this Health Officer"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    @property
    def is_admin_role(self) -> bool:
        return self.role == UserRole.ADMIN or self.is_superuser

    @property
    def is_asha_worker(self) -> bool:
        return self.role == UserRole.ASHA_WORKER

    @property
    def is_health_officer(self) -> bool:
        return self.role == UserRole.HEALTH_OFFICER

    def __str__(self):
        return f"{self.username} [{self.get_role_display()}]"
