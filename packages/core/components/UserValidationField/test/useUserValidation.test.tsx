import { act, render } from "@testing-library/react";
import { expect } from "chai";
import { get as _get } from "lodash";
import * as React from "react";
import { Provider } from "react-redux";
import { createSandbox } from "sinon";

import useUserValidation, { UserValidation } from "../useUserValidation";
import { initialState, interaction } from "../../../state";
import { configureMockStore } from "../../../util/redux-utils";

describe("useUserValidation", () => {
    const sandbox = createSandbox();
    let validateUser: sinon.SinonStub;

    beforeEach(() => {
        validateUser = sandbox.stub();
        sandbox.stub(interaction.selectors, "getPipelineService").returns({ validateUser } as any);
    });

    afterEach(() => {
        sandbox.restore();
    });

    function renderHook(required = true) {
        const result = { current: undefined as unknown as UserValidation };
        function TestComponent() {
            result.current = useUserValidation(required);
            return null;
        }
        const { store } = configureMockStore({ state: initialState });
        render(
            <Provider store={store}>
                <TestComponent />
            </Provider>
        );
        return result;
    }

    const typeUser = (result: { current: UserValidation }, value: string) =>
        act(() => result.current.setUserId(value));

    describe("onBlur", () => {
        it("does not return an error if user validates successfully", async () => {
            // Arrange
            validateUser.resolves(true);
            const result = renderHook();

            // Act
            typeUser(result, "first.last");
            await act(() => result.current.onBlur());

            // Assert
            expect(validateUser.calledOnceWith("first.last")).to.equal(true);
            expect(result.current.error).to.equal(undefined);
        });

        it("returns an error when user does not exist", async () => {
            // Arrange
            validateUser.resolves(false);
            const result = renderHook();

            // Act
            typeUser(result, "foo bar");
            await act(() => result.current.onBlur());

            // Assert
            expect(validateUser.calledOnceWith("foo bar")).to.equal(true);
            expect(result.current.error).to.equal("User not found in Active Directory.");
        });

        it("returns a retry error when search fails", async () => {
            // Arrange
            validateUser.rejects(new Error("Something failed"));
            const result = renderHook();

            // Act
            typeUser(result, "first.last");
            await act(() => result.current.onBlur());

            // Assert
            expect(result.current.error).to.equal("Unable to validate user. Please try again.");
        });
    });

    describe("validate", () => {
        it("returns false and shows an error if empty and required", async () => {
            // Arrange
            const result = renderHook(true); // required

            // Act
            let valid: boolean | undefined;
            await act(async () => {
                valid = await result.current.validate();
            });

            // Assert
            expect(valid).to.equal(false);
            expect(result.current.error).to.equal("This field is required.");
            expect(validateUser.called).to.equal(false);
        });

        it("returns false but does not show an error if empty and not required", async () => {
            // Arrange
            const result = renderHook(false);

            // Act
            let valid: boolean | undefined;
            await act(async () => {
                valid = await result.current.validate();
            });

            // Assert
            expect(valid).to.equal(false);
            expect(result.current.error).to.be.undefined;
            expect(validateUser.called).to.equal(false);
        });

        it("validates against the service if user field never blurs", async () => {
            // Arrange
            validateUser.resolves(true);
            const result = renderHook();
            typeUser(result, "first.last");

            // Act
            let valid: boolean | undefined;
            await act(async () => {
                valid = await result.current.validate();
            });

            // Assert
            expect(valid).to.equal(true);
            expect(validateUser.calledOnce).to.equal(true);
        });

        it("skips the service call if user was already validated on blur", async () => {
            // Arrange
            validateUser.resolves(true);
            const result = renderHook();
            typeUser(result, "first.last");
            await act(() => result.current.onBlur());

            // Act
            let valid: boolean | undefined;
            await act(async () => {
                valid = await result.current.validate();
            });

            // Assert
            expect(valid).to.equal(true);
            expect(validateUser.calledOnce).to.equal(true); // only the blur call
        });

        it("returns false and shows an error for invalid user", async () => {
            // Arrange
            validateUser.resolves(false);
            const result = renderHook();
            typeUser(result, "not a username");

            // Act
            let valid: boolean | undefined;
            await act(async () => {
                valid = await result.current.validate();
            });

            // Assert
            expect(valid).to.equal(false);
            expect(validateUser.called).to.equal(true);
            expect(result.current.error).to.equal("User not found in Active Directory.");
        });
    });
});
