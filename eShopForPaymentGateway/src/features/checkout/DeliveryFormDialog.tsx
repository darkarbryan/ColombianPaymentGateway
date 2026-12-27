import { useEffect, useState } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '../../app/store';
import { RequestStatus } from '../../shared/request-status';
import {
  CheckoutStep,
  closeDelivery,
  saveDelivery,
  saveDeliveryDraft,
} from './checkout-slice';
import {
  emptyDeliveryDetails,
  legalIdTypes,
  type DeliveryDetails,
  type LegalIdType,
} from './checkout-types';
import {
  normalizeDelivery,
  validateDelivery,
  type DeliveryErrors,
  type DeliveryField,
} from './delivery-validation';
import { clearCities, loadCities, loadDepartments } from './geography-slice';

const legalIdLabels: Record<LegalIdType, string> = {
  CC: 'Cédula de ciudadanía',
  CE: 'Cédula de extranjería',
  NIT: 'NIT',
  PP: 'Pasaporte',
  TI: 'Tarjeta de identidad',
  PPT: 'Permiso por protección temporal',
};

export function DeliveryFormDialog() {
  const checkout = useSelector((state: RootState) => state.checkout);
  if (checkout.step !== CheckoutStep.delivery) {
    return null;
  }
  return <OpenDeliveryForm initialDetails={checkout.delivery ?? emptyDeliveryDetails} />;
}

function OpenDeliveryForm({
  initialDetails,
}: {
  initialDetails: DeliveryDetails;
}) {
  const dispatch = useDispatch<AppDispatch>();
  const geography = useSelector((state: RootState) => state.geography);
  const [details, setDetails] = useState<DeliveryDetails>(initialDetails);
  const [errors, setErrors] = useState<DeliveryErrors>({});

  useEffect(() => {
    void dispatch(loadDepartments());
    if (initialDetails.departmentId) {
      void dispatch(loadCities(initialDetails.departmentId));
    } else {
      dispatch(clearCities());
    }
  }, [dispatch, initialDetails.departmentId]);

  function rememberDetails(next: DeliveryDetails) {
    setDetails(next);
    dispatch(saveDeliveryDraft(next));
  }

  function updateField(field: DeliveryField, value: string) {
    rememberDetails({ ...details, [field]: value });
  }

  function changeDepartment(departmentId: string) {
    rememberDetails({ ...details, departmentId, cityId: '' });
    if (departmentId) {
      void dispatch(loadCities(departmentId));
    } else {
      dispatch(clearCities());
    }
  }

  function submit() {
    const nextErrors = validateDelivery(details);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }
    dispatch(saveDelivery(normalizeDelivery(details)));
  }

  return (
    <Dialog open onClose={() => dispatch(closeDelivery())} fullWidth>
      <DialogTitle>Datos de entrega</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {geography.message ? (
            <Typography>{geography.message}</Typography>
          ) : null}
          <TextField
            label="Nombre completo"
            value={details.fullName}
            error={Boolean(errors.fullName)}
            helperText={errors.fullName}
            onChange={(event) => updateField('fullName', event.target.value)}
          />
          <TextField
            label="Correo"
            value={details.email}
            error={Boolean(errors.email)}
            helperText={errors.email}
            onChange={(event) => updateField('email', event.target.value)}
          />
          <TextField
            label="Teléfono"
            value={details.phoneNumber}
            error={Boolean(errors.phoneNumber)}
            helperText={errors.phoneNumber}
            onChange={(event) => updateField('phoneNumber', event.target.value)}
          />
          <TextField
            select
            label="Tipo de documento"
            value={details.legalIdType}
            error={Boolean(errors.legalIdType)}
            helperText={errors.legalIdType}
            onChange={(event) => updateField('legalIdType', event.target.value)}
          >
            {legalIdTypes.map((type) => (
              <MenuItem key={type} value={type}>
                {legalIdLabels[type]}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Documento"
            value={details.legalId}
            error={Boolean(errors.legalId)}
            helperText={errors.legalId}
            onChange={(event) => updateField('legalId', event.target.value)}
          />
          <TextField
            label="Destinatario"
            value={details.recipientName}
            error={Boolean(errors.recipientName)}
            helperText={errors.recipientName}
            onChange={(event) =>
              updateField('recipientName', event.target.value)
            }
          />
          <TextField
            label="Dirección"
            value={details.addressLine1}
            error={Boolean(errors.addressLine1)}
            helperText={errors.addressLine1}
            onChange={(event) =>
              updateField('addressLine1', event.target.value)
            }
          />
          <TextField
            label="Complemento"
            value={details.addressLine2}
            error={Boolean(errors.addressLine2)}
            helperText={errors.addressLine2}
            onChange={(event) =>
              updateField('addressLine2', event.target.value)
            }
          />
          <TextField
            select
            label="Departamento"
            value={details.departmentId}
            error={Boolean(errors.departmentId)}
            helperText={errors.departmentId}
            disabled={geography.departmentsStatus === RequestStatus.loading}
            onChange={(event) => changeDepartment(event.target.value)}
          >
            {geography.departments.map((department) => (
              <MenuItem key={department.id} value={department.id}>
                {department.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Ciudad"
            value={details.cityId}
            error={Boolean(errors.cityId)}
            helperText={errors.cityId}
            disabled={
              !details.departmentId ||
              geography.citiesStatus === RequestStatus.loading
            }
            onChange={(event) => updateField('cityId', event.target.value)}
          >
            {geography.cities.map((city) => (
              <MenuItem key={city.id} value={city.id}>
                {city.name}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => dispatch(closeDelivery())}>Cancelar</Button>
        <Button variant="contained" onClick={submit}>
          Continuar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
