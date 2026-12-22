"use client";
import { updateStoreSettingsAction } from "@/actions/superadmin";
import type { storeSettingsTable } from "@/db/schema";
import { useActionState } from "react";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "../../ui/field";
import { Input } from "../../ui/input";
import { Button } from "../../ui/button";
import { Checkbox } from "../../ui/checkbox";

type StoreSettingsType = typeof storeSettingsTable.$inferSelect;

type Props = {
  data: StoreSettingsType;
};

const initialState = {
  success: false,
  message: "",
  statusCode: 0,
};

const StoreSettingsForm = ({ data }: Props) => {
  const [state, formAction, isPending] = useActionState(
    updateStoreSettingsAction,
    initialState,
  );

  return (
    <div className="rounded-lg border bg-background p-6 shadow-sm">
      <form action={formAction}>
        <FieldSet className="space-y-6">
          <FieldLegend>Shop Setting Page</FieldLegend>
          <FieldDescription>
            This page is for controlling shop information
          </FieldDescription>

          {state.message && (
            <p
              className={
                state.success
                  ? "text-sm font-medium text-green-600"
                  : "text-sm font-medium text-red-600"
              }
            >
              {state.message}
            </p>
          )}

          <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="shopName">Shop Name</FieldLabel>
              <Input
                type="text"
                id="shopName"
                name="shopName"
                defaultValue={data.shopName}
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="inquiryPhone">Inquiry Phone</FieldLabel>
              <Input
                type="tel"
                pattern="[0-9]{10}"
                id="inquiryPhone"
                placeholder="1122334455"
                name="inquiryPhone"
                defaultValue={data.inquiryPhone}
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="whatsappNumber">Whatsapp Number</FieldLabel>
              <Input
                type="tel"
                pattern="[0-9]{10}"
                id="whatsappNumber"
                placeholder="1122334455"
                name="whatsappNumber"
                defaultValue={data.whatsappNumber}
                required
              />
            </Field>
          </FieldGroup>

          <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="shopTiming">Shop Timing</FieldLabel>
              <Input
                type="text"
                id="shopTiming"
                name="shopTiming"
                placeholder="Mon - Sun, 10AM - 8PM"
                defaultValue={data.shopTiming ?? ""}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="shopLat">Shop Latitude</FieldLabel>
              <Input
                type="number"
                step="any"
                id="shopLat"
                name="shopLat"
                defaultValue={data.shopLat}
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="shopLng">Shop Longitude</FieldLabel>
              <Input
                type="number"
                step="any"
                id="shopLng"
                name="shopLng"
                defaultValue={data.shopLng}
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="maxRentalRadiusKm">
                Maximum Rental Radius (Km)
              </FieldLabel>
              <Input
                type="number"
                step="any"
                id="maxRentalRadiusKm"
                name="maxRentalRadiusKm"
                defaultValue={data.maxRentalRadiusKm ?? ""}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="shopPincode">Shop Pincode</FieldLabel>
              <Input
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                id="shopPincode"
                name="shopPincode"
                defaultValue={data.shopPincode}
                required
              />
            </Field>
          </FieldGroup>

          <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="puneShippingFee">
                Pune Shipping Fee (₹)
              </FieldLabel>
              <Input
                type="number"
                id="puneShippingFee"
                name="puneShippingFee"
                placeholder="50"
                defaultValue={data.puneShippingFee ?? ""}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="outsidePuneShippingFee">
                Outside Pune Shipping Fee (₹)
              </FieldLabel>
              <Input
                type="number"
                id="outsidePuneShippingFee"
                name="outsidePuneShippingFee"
                placeholder="150"
                defaultValue={data.outsidePuneShippingFee ?? ""}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="shopUpiId">
                Shop UPI ID for Payment
              </FieldLabel>
              <Input
                type="text"
                id="shopUpiId"
                name="shopUpiId"
                defaultValue={data.shopUpiId}
                required
                placeholder="ownername1111@example"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="upiPayeeName">
                Shop UPI Payee Name
              </FieldLabel>
              <Input
                type="text"
                id="upiPayeeName"
                name="upiPayeeName"
                defaultValue={data.upiPayeeName}
                required
                placeholder="Owner Name"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="fallbackStaticUpiQrKey">
                QR Code Image Key (Storage Key)
              </FieldLabel>
              <Input
                type="text"
                id="fallbackStaticUpiQrKey"
                name="fallbackStaticUpiQrKey"
                defaultValue={data.fallbackStaticUpiQrKey ?? ""}
              />
            </Field>
          </FieldGroup>

          <Field orientation="horizontal">
            <Checkbox
              id="ordersPaused"
              name="ordersPaused"
              defaultChecked={data.ordersPaused}
            />
            <FieldLabel htmlFor="ordersPaused">Pause Orders</FieldLabel>
          </Field>

          <Field orientation="horizontal">
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : "Submit"}
            </Button>
          </Field>
        </FieldSet>
      </form>
    </div>
  );
};

export default StoreSettingsForm;
