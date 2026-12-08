import { FormControl, FormGroup } from '@angular/forms';
import {
  evaluatePasswordSecurity,
  passwordMatchValidator,
  strongPasswordValidator
} from './password.validators';

describe('Password Validators', () => {
  describe('evaluatePasswordSecurity', () => {
    it('debe marcar todas las reglas como válidas para una contraseña segura', () => {
      const status = evaluatePasswordSecurity('Segura2026!');
      expect(status.minLength).toBeTrue();
      expect(status.maxLength).toBeTrue();
      expect(status.hasUpperAndLower).toBeTrue();
      expect(status.hasNumber).toBeTrue();
      expect(status.hasSpecialChar).toBeTrue();
      expect(status.noSpaces).toBeTrue();
      expect(status.allValid).toBeTrue();
    });

    it('debe manejar null o undefined sin errores', () => {
      const statusNull = evaluatePasswordSecurity(null);
      const statusUndef = evaluatePasswordSecurity(undefined);
      expect(statusNull.allValid).toBeFalse();
      expect(statusUndef.allValid).toBeFalse();
    });

    it('debe detectar contraseña muy corta, muy larga, sin mayúsculas, sin número, sin símbolo o con espacios', () => {
      expect(evaluatePasswordSecurity('Ab1!').minLength).toBeFalse();
      expect(evaluatePasswordSecurity('Aa1!12345678901234567890').maxLength).toBeFalse();
      expect(evaluatePasswordSecurity('minuscula1!').hasUpperAndLower).toBeFalse();
      expect(evaluatePasswordSecurity('MAYUSCULA1!').hasUpperAndLower).toBeFalse();
      expect(evaluatePasswordSecurity('SinNumero!').hasNumber).toBeFalse();
      expect(evaluatePasswordSecurity('SinSimbolo1').hasSpecialChar).toBeFalse();
      expect(evaluatePasswordSecurity('Con Espacio1!').noSpaces).toBeFalse();
    });
  });

  describe('strongPasswordValidator', () => {
    const validator = strongPasswordValidator();

    it('debe retornar null cuando el control está vacío (delegado a Validators.required)', () => {
      expect(validator(new FormControl(''))).toBeNull();
    });

    it('debe retornar null cuando la contraseña cumple todas las reglas', () => {
      expect(validator(new FormControl('ForoDuoc2026!'))).toBeNull();
    });

    it('debe retornar todos los códigos de error correspondientes cuando incumple reglas', () => {
      const errorsShort = validator(new FormControl('abc '));
      expect(errorsShort).toEqual({
        minLengthRule: true,
        upperLowerRule: true,
        numberRule: true,
        specialCharRule: true,
        noSpacesRule: true
      });

      const errorsLong = validator(new FormControl('Aa1!56789012345678901'));
      expect(errorsLong).toEqual({ maxLengthRule: true });
    });
  });

  describe('passwordMatchValidator', () => {
    it('debe retornar null cuando las contraseñas coinciden o están vacías', () => {
      const group = new FormGroup(
        {
          password: new FormControl('ForoDuoc2026!'),
          confirmPassword: new FormControl('ForoDuoc2026!')
        },
        { validators: passwordMatchValidator() }
      );
      expect(group.errors).toBeNull();

      group.setValue({ password: '', confirmPassword: '' });
      expect(group.errors).toBeNull();
    });

    it('debe retornar passwordMismatch cuando no coinciden', () => {
      const group = new FormGroup(
        {
          password: new FormControl('ForoDuoc2026!'),
          confirmPassword: new FormControl('OtraClave2026!')
        },
        { validators: passwordMatchValidator('password', 'confirmPassword') }
      );
      expect(group.errors).toEqual({ passwordMismatch: true });
    });
  });
});
