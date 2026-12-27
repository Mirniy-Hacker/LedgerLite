from django.urls import path

from crm import views

urlpatterns = [
    path("managers", views.ManagersView.as_view()),
    path("clients", views.ClientsView.as_view()),
    path("clients/<int:pk>", views.ClientView.as_view()),
    path("invoices", views.InvoicesView.as_view()),
    path("invoices/<int:pk>", views.InvoiceView.as_view()),
    path("invoices/<int:pk>/status", views.InvoiceStatusView.as_view()),
    path("invoices/<int:pk>/cancel-refund", views.CancelRefundView.as_view()),
    path("invoices/<int:pk>/payments", views.InvoicePaymentsView.as_view()),
    path("payments/<int:pk>/void", views.VoidPaymentView.as_view()),
    path("debts", views.DebtsView.as_view()),
    path("analytics", views.AnalyticsView.as_view()),
]
