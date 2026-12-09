from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth import get_user_model
from locations.models import Village, PrimaryHealthCenter

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    assigned_village_name = serializers.CharField(source='assigned_village.name', read_only=True)
    assigned_phc_name = serializers.CharField(source='assigned_phc.name', read_only=True)
    role_display = serializers.CharField(source='get_role_display', read_only=True)

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name',
            'role', 'role_display', 'phone_number', 'employee_id',
            'assigned_village', 'assigned_village_name',
            'assigned_phc', 'assigned_phc_name',
            'is_admin_role', 'is_asha_worker', 'is_health_officer',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'is_admin_role', 'is_asha_worker', 'is_health_officer']


class UserRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True, min_length=8)

    class Meta:
        model = User
        fields = [
            'id', 'username', 'password', 'email', 'first_name', 'last_name',
            'role', 'phone_number', 'employee_id',
            'assigned_village', 'assigned_phc'
        ]

    def create(self, validated_data):
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Enhanced JWT token serializer that includes user metadata and role in response.
    """
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['username'] = user.username
        token['role'] = user.role
        token['email'] = user.email
        token['employee_id'] = user.employee_id
        if user.assigned_village_id:
            token['assigned_village_id'] = str(user.assigned_village_id)
        if user.assigned_phc_id:
            token['assigned_phc_id'] = str(user.assigned_phc_id)
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data['user'] = UserSerializer(self.user).data
        return data
