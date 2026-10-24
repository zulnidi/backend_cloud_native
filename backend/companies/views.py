from rest_framework import permissions, status, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from companies.container import get_services


class OwnedResourceViewSet(viewsets.ViewSet):
    """CRUD sobre un servicio con alcance por usuario (uid de Firebase).

    Las subclases indican cuál servicio usar; la lógica HTTP vive aquí una sola vez.
    """

    permission_classes = [permissions.IsAuthenticated]
    lookup_value_regex = r'[0-9a-zA-Z]+'

    def service(self):
        raise NotImplementedError

    def list(self, request):
        return Response(self.service().list(request.user.uid, **self.list_filters(request)))

    def list_filters(self, request):
        return {}

    def create(self, request):
        return Response(self.service().create(request.user.uid, request.data), status=status.HTTP_201_CREATED)

    def retrieve(self, request, pk=None):
        return Response(self.service().get(request.user.uid, pk))

    def partial_update(self, request, pk=None):
        return Response(self.service().update(request.user.uid, pk, request.data))

    update = partial_update

    def destroy(self, request, pk=None):
        self.service().delete(request.user.uid, pk)
        return Response(status=status.HTTP_204_NO_CONTENT)


class CompanyViewSet(OwnedResourceViewSet):
    def service(self):
        return get_services()[0]


class MaterialListingViewSet(OwnedResourceViewSet):
    def service(self):
        return get_services()[1]

    def list_filters(self, request):
        return {'status': request.query_params.get('status')}


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def health(request):
    return Response({'status': 'ok'})
